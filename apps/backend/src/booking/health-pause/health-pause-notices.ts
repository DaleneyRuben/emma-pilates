import type { Prisma } from '../../generated/prisma/client';
import { StaffRole } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { boliviaDate } from '../../time/bolivia-time';
import { civilDayMonth } from '../../time/list-moment';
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
): Notice => {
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
            message: 'Tu pausa terminó: ya puedes reservar.',
          }
        : { type: 'plan_paused', title: 'Plan en pausa', message: until };
    case 'changed':
      return {
        type: 'plan_pause_changed',
        title: 'Pausa cambiada',
        message:
          dates.endsOn < today
            ? 'Tu pausa terminó: ya puedes reservar.'
            : until,
      };
    case 'ended':
      return {
        type: 'plan_pause_ended',
        title: 'Pausa terminada',
        message: 'Tu pausa terminó: ya puedes reservar.',
      };
    case 'removed':
      return {
        type: 'plan_pause_ended',
        title: 'Pausa quitada',
        message: 'Tu plan ya no tendrá pausa.',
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

export type HealthPauseAudience = { client: boolean; administrators: boolean };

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
    tell: HealthPauseAudience;
    actor: { accountId: string; role: StaffRole | null };
    now: Date;
  },
): Promise<void> => {
  const { event, pause, tell, actor, now } = input;
  const businessEventKey = `plan-pause:${pause.id}:${pause.version}`;
  const client = await transaction.client.findUniqueOrThrow({
    where: { id: pause.clientId },
    select: { name: true, account: { select: { id: true } } },
  });
  if (tell.client && client.account !== null) {
    await recordNotification(transaction, {
      ...clientNotice(event, pause, boliviaDate(now)),
      accountId: client.account.id,
      category: 'subscription_payment',
      businessEventKey,
      destination: { type: 'subscription', id: pause.subscriptionId },
      occurredAt: now,
    });
  }
  if (!tell.administrators || actor.role !== StaffRole.COORDINATOR) return;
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
