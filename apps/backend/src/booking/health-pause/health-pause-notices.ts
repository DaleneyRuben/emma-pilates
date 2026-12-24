import type { Prisma } from '../../generated/prisma/client';
import { StaffRole } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { readBookingOpening } from '../studio-settings/booking-opening';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import { civilDayMonth, civilSpan } from '../../time/list-moment';
import { readWholePause } from './live-pauses';
import { withItsHalves } from './pause-halves';
import type { HealthPauseDates } from './plan-health-pause';

type Transaction = Prisma.TransactionClient;

export type HealthPauseEvent = 'granted' | 'changed' | 'ended' | 'removed';

type Notice = { type: string; title: string; message: string };

// She never reads «por salud», on the notice or in its type (owner
// 2026-12-22): to her it is her plan's pause.
export const clientNotice = (
  event: HealthPauseEvent,
  dates: HealthPauseDates,
  today: Date,
  bookingOpen = true,
  /** The normal pause that is hers again once this one is removed. */
  back: HealthPauseDates | null = null,
): Notice => {
  // Before booking opens (booking ADR-0022) her pause ends and no more.
  const over = bookingOpen
    ? 'Tu pausa terminó: ya puedes reservar.'
    : 'Tu pausa terminó.';
  const until =
    dates.startsOn > today
      ? `Tu plan estará en pausa del ${civilDayMonth(dates.startsOn)} al ${civilDayMonth(dates.endsOn)}.`
      : `Tu plan está en pausa hasta el ${civilDayMonth(dates.endsOn)}.`;
  switch (event) {
    case 'granted':
      // Told of a pause already over, there is only the good news.
      return dates.endsOn < today
        ? {
            type: 'plan_pause_ended',
            title: 'Pausa terminada',
            message: over,
          }
        : { type: 'plan_paused', title: 'Plan en pausa', message: until };
    case 'changed':
      return {
        type: 'plan_pause_changed',
        title: 'Pausa cambiada',
        message: dates.endsOn < today ? over : until,
      };
    case 'ended':
      return {
        type: 'plan_pause_ended',
        title: 'Pausa terminada',
        message: over,
      };
    case 'removed':
      return {
        type: 'plan_pause_ended',
        title: 'Pausa quitada',
        message:
          back === null
            ? 'Tu plan ya no tendrá pausa.'
            : `Vuelve tu pausa ${civilSpan(back.startsOn, back.endsOn)}.`,
      };
  }
};

const firstName = (name: string): string => name.trim().split(/\s+/)[0];

export const administratorNotice = (
  event: HealthPauseEvent,
  dates: HealthPauseDates,
  names: { coordinator: string; client: string },
): Notice => {
  const who = firstName(names.coordinator);
  const client = firstName(names.client);
  const until = civilDayMonth(dates.endsOn);
  const type = 'client_plan_pause';
  switch (event) {
    case 'granted':
      return {
        type,
        title: 'Plan en pausa',
        message: `${who} puso en pausa el plan de ${client} hasta el ${until}.`,
      };
    case 'changed':
      return {
        type,
        title: 'Pausa cambiada',
        message: `${who} cambió la pausa de ${client}: hasta el ${until}.`,
      };
    case 'ended':
    case 'removed':
      return {
        type,
        title: 'Pausa terminada',
        message: `${who} terminó la pausa de ${client}.`,
      };
  }
};

// A renewal may have left the pause in two rows (booking ADR-0005): she hears
// of the whole of it, and that it is over only when no half is left.
const asSheHasIt = async (
  transaction: Transaction,
  event: HealthPauseEvent,
  pause: HealthPauseDates & { id: string; clientId: string },
  today: Date,
  back: HealthPauseDates | null,
): Promise<{ event: HealthPauseEvent; dates: HealthPauseDates }> => {
  const { clientId } = pause;
  if (event === 'granted' || event === 'changed') {
    const whole = await readWholePause(transaction, clientId, pause.startsOn);
    return { event, dates: whole ?? pause };
  }
  const halves = await transaction.healthPause.findMany({
    where: {
      id: { in: await withItsHalves(transaction, pause), not: pause.id },
      deletedAt: null,
    },
    orderBy: { startsOn: 'asc' },
    select: { startsOn: true, endsOn: true },
  });
  const left = halves.find(({ endsOn }) => endsOn >= today);
  if (left !== undefined) return { event: 'changed', dates: left };
  // The half that begins today goes, and the days before it were a pause.
  const eve = addCivilDays(pause.startsOn, -1).getTime();
  const began = halves.some(({ endsOn }) => endsOn.getTime() === eve);
  return { event: began && back === null ? 'ended' : event, dates: pause };
};

/** The Administrators hear only when a Coordinator did it. */
export const recordHealthPauseNotices = async (
  transaction: Transaction,
  recordNotification: NotificationRecorder,
  input: {
    event: HealthPauseEvent;
    pause: HealthPauseDates & {
      id: string;
      clientId: string;
      subscriptionId: string;
      version: number;
    };
    tell: boolean;
    /** The normal pause a removal gives back. */
    back?: HealthPauseDates | null;
    actor: { accountId: string; role: StaffRole | null };
    now: Date;
  },
): Promise<void> => {
  const { event, pause, actor, now } = input;
  if (!input.tell) return;
  const businessEventKey = `plan-pause:${pause.id}:${pause.version}`;
  const client = await transaction.client.findUniqueOrThrow({
    where: { id: pause.clientId },
    select: { name: true, account: { select: { id: true } } },
  });
  if (client.account !== null) {
    const today = boliviaDate(now);
    const hers = await asSheHasIt(
      transaction,
      event,
      pause,
      today,
      input.back ?? null,
    );
    await recordNotification(transaction, {
      ...clientNotice(
        hers.event,
        hers.dates,
        today,
        (await readBookingOpening(transaction, now)).open,
        input.back,
      ),
      accountId: client.account.id,
      category: 'subscription_payment',
      businessEventKey,
      destination: { type: 'subscription', id: pause.subscriptionId },
      occurredAt: now,
    });
  }
  if (actor.role !== StaffRole.COORDINATOR) return;
  const coordinator = await transaction.staffMember.findFirstOrThrow({
    where: { account: { id: actor.accountId } },
    select: { name: true },
  });
  const administrators = await transaction.account.findMany({
    where: {
      activatedAt: { not: null },
      disabledAt: null,
      deletedAt: null,
      staffMember: { role: StaffRole.ADMINISTRATOR, deletedAt: null },
    },
    select: { id: true },
  });
  for (const administrator of administrators) {
    await recordNotification(transaction, {
      ...administratorNotice(event, pause, {
        coordinator: coordinator.name,
        client: client.name,
      }),
      accountId: administrator.id,
      category: 'subscription_payment',
      businessEventKey,
      destination: { type: 'client', id: pause.clientId },
      occurredAt: now,
    });
  }
};
