import { Prisma, type PrismaClient } from '../../generated/prisma/client';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import {
  healthPauseBlocker,
  lastAttendedOn,
  type HealthPauseBlocker,
} from './health-pause-blocker';
import { HealthPauseError } from './health-pause-errors';
import type { HealthPauseEvent } from './health-pause-notices';
import { changesOfItsDays, readSaleMoves } from './kept-days';
import { loadHealthPauseFacts } from './load-health-pause';
import {
  pauseStateOf,
  readWholePauses,
  type WholePause,
  type WholePauseState,
} from './whole-health-pause';

export type HealthPauseChangeLine = {
  kind: HealthPauseEvent;
  /** The dates it left; null once removed. */
  startsOn: Date | null;
  endsOn: Date | null;
  planEndsOn: Date;
  changedAt: Date;
  changedByName: string | null;
};

export type HealthPauseDetail = {
  id: string;
  version: number;
  state: WholePauseState;
  startsOn: Date;
  endsOn: Date;
  canBookFrom: Date;
  planName: string;
  /** The plan's end before the pause was granted, and the one it left. */
  planEndsOnBefore: Date;
  planEndsOn: Date;
  note: string | null;
  /** Not the sales that moved it to another plan and kept its days. */
  changes: HealthPauseChangeLine[];
  /** Only when a renewal split it: the pause this row is a half of. */
  wholePause?: WholePause;
};

export type ClientHealthPauses = {
  /** Newest first. */
  pauses: HealthPauseDetail[];
  /** Why none can be granted now, whatever the dates. */
  blocker: HealthPauseBlocker | null;
  observedPaymentId: string | null;
  lastAttendedOn: Date | null;
};

const detailSelect = {
  id: true,
  version: true,
  startsOn: true,
  endsOn: true,
  note: true,
  deletedAt: true,
  subscription: { select: { planNameSnapshot: true } },
  changes: {
    orderBy: { changedAt: 'asc' },
    select: {
      kind: true,
      startsOnBefore: true,
      endsOnBefore: true,
      startsOnAfter: true,
      endsOnAfter: true,
      planEndsOnBefore: true,
      planEndsOnAfter: true,
      changedAt: true,
      changedByAccount: { select: { staffMember: { select: { name: true } } } },
    },
  },
} satisfies Prisma.HealthPauseSelect;

export const readClientHealthPauses = (
  prisma: PrismaClient,
  input: { clientId: string; now: Date },
): Promise<ClientHealthPauses> =>
  prisma.$transaction(
    async (transaction) => {
      const { clientId, now } = input;
      const client = await transaction.client.findFirst({
        where: { id: clientId, deletedAt: null },
        select: { id: true },
      });
      if (client === null) {
        throw new HealthPauseError('health_pause_client_not_found');
      }
      const rows = await transaction.healthPause.findMany({
        where: { clientId },
        orderBy: [{ startsOn: 'desc' }, { createdAt: 'desc' }],
        select: detailSelect,
      });
      const { facts } = await loadHealthPauseFacts(transaction, {
        clientId,
        since: new Date(0),
        now,
        current: null,
      });
      const blocker = healthPauseBlocker(facts);
      const observed =
        blocker !== 'health_pause_payment_observed'
          ? null
          : await transaction.payment.findFirst({
              where: {
                subscription: {
                  id: {
                    in: facts.plans
                      .filter((plan) => plan.held)
                      .map((plan) => plan.id),
                  },
                },
              },
              orderBy: { createdAt: 'desc' },
              select: { id: true },
            });
      const today = boliviaDate(now);
      const wholes = await readWholePauses(transaction, [clientId], today);
      const moves = await readSaleMoves(
        transaction,
        clientId,
        rows.map(({ id }) => id),
      );
      return {
        blocker,
        observedPaymentId: observed?.id ?? null,
        lastAttendedOn: lastAttendedOn(facts),
        pauses: rows.map((row) => ({
          id: row.id,
          version: row.version,
          state: pauseStateOf(row, today),
          startsOn: row.startsOn,
          endsOn: row.endsOn,
          canBookFrom: addCivilDays(row.endsOn, 1),
          planName: row.subscription.planNameSnapshot,
          planEndsOnBefore: row.changes[0].planEndsOnBefore,
          planEndsOn: row.changes.at(-1)!.planEndsOnAfter,
          // A voided plan takes its pauses off with the note still written.
          note: row.deletedAt === null ? row.note : null,
          changes: changesOfItsDays(row, moves).map((change) => ({
            kind: change.kind as HealthPauseEvent,
            startsOn: change.startsOnAfter,
            endsOn: change.endsOnAfter,
            planEndsOn: change.planEndsOnAfter,
            changedAt: change.changedAt,
            changedByName: change.changedByAccount.staffMember?.name ?? null,
          })),
          ...(wholes.has(row.id) ? { wholePause: wholes.get(row.id) } : {}),
        })),
      };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
  );
