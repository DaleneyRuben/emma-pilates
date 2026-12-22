import { Prisma, type PrismaClient } from '../../generated/prisma/client';
import { retrySerializable } from '../../database/retry-serializable';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { auditActorOf } from '../../system-identity/authentication/audit-actor';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import { runsOperations } from '../staff-access';
import { HealthPauseError } from './health-pause-errors';
import {
  loadHealthPauseFacts,
  type LoadedHealthPause,
} from './load-health-pause';
import {
  planHealthPause,
  type HealthPauseDates,
  type HealthPauseOutcome,
} from './plan-health-pause';
import { removeHealthPause } from './remove-health-pause';
import { applyHealthPause, type Actor } from './settle-health-pause';
import { loadHealthPause, type StoredHealthPause } from './stored-health-pause';

type Transaction = Prisma.TransactionClient;

const requireActor = (principal: AuthenticatedPrincipal): Actor => {
  if (!runsOperations(principal)) {
    throw new HealthPauseError('health_pause_access_denied');
  }
  return { accountId: principal.accountId, audit: auditActorOf(principal) };
};

const cleanNote = (note: string | null): string | null => {
  const text = note?.trim() ?? '';
  if (text.length > 300)
    throw new HealthPauseError('health_pause_note_invalid');
  return text === '' ? null : text;
};

const sameDates = (one: HealthPauseDates, other: HealthPauseDates): boolean =>
  one.startsOn.getTime() === other.startsOn.getTime() &&
  one.endsOn.getTime() === other.endsOn.getTime();

// Two people at once: PostgreSQL may name the constraint the second one hit
// (the crossing dates, the repeated key) before it sees the conflict. Read
// again, it finds the first one's pause and answers for it.
const isRaceConstraint = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  (error.code === 'P2039' || error.code === 'P2002');

const decide = async (
  transaction: Transaction,
  input: {
    clientId: string;
    dates: HealthPauseDates;
    current: StoredHealthPause | null;
    now: Date;
  },
): Promise<{ loaded: LoadedHealthPause; outcome: HealthPauseOutcome }> => {
  const { dates, current } = input;
  const since =
    current !== null && current.startsOn < dates.startsOn
      ? current.startsOn
      : dates.startsOn;
  const loaded = await loadHealthPauseFacts(transaction, { ...input, since });
  const outcome = planHealthPause(loaded.facts, dates, current ?? undefined);
  if (!outcome.allowed) throw new HealthPauseError(outcome.code);
  return { loaded, outcome };
};

export const createHealthPauseCommands = (
  prisma: PrismaClient,
  dependencies: { now: () => Date; recordNotification: NotificationRecorder },
) => {
  const { recordNotification } = dependencies;
  // One Client at a time: everything the decision reads hangs from her row,
  // and a second decision on her waits here and then reads the first.
  const inTransaction = <Result>(
    work: (transaction: Transaction) => Promise<Result>,
  ): Promise<Result> =>
    retrySerializable(
      () =>
        prisma.$transaction(work, {
          isolationLevel: 'Serializable',
          timeout: 15_000,
        }),
      { retryAlso: isRaceConstraint },
    );

  const lockClient = async (
    transaction: Transaction,
    clientId: string,
  ): Promise<void> => {
    await transaction.$queryRaw`SELECT "id" FROM "booking"."clients" WHERE "id" = ${clientId}::uuid FOR UPDATE`;
    const client = await transaction.client.findFirst({
      where: { id: clientId, deletedAt: null },
      select: { id: true },
    });
    if (client === null) {
      throw new HealthPauseError('health_pause_client_not_found');
    }
  };

  const lockPause = async (
    transaction: Transaction,
    id: string,
  ): Promise<StoredHealthPause> => {
    const found = await loadHealthPause(transaction, id);
    if (found === null) throw new HealthPauseError('health_pause_not_found');
    await lockClient(transaction, found.clientId);
    return found;
  };

  const grant = async (
    command: HealthPauseDates & {
      clientId: string;
      note: string | null;
      requestKey: string;
    },
    principal: AuthenticatedPrincipal,
  ): Promise<{ id: string }> => {
    const actor = requireActor(principal);
    const note = cleanNote(command.note);
    return inTransaction(async (transaction) => {
      await lockClient(transaction, command.clientId);
      // The same request again answers with what it did, whatever happened to
      // the pause since.
      const repeated = await transaction.healthPause.findUnique({
        where: { requestKey: command.requestKey },
        select: {
          id: true,
          clientId: true,
          grantedByAccountId: true,
          changes: {
            where: { kind: 'granted' },
            select: { startsOnAfter: true, endsOnAfter: true },
          },
        },
      });
      if (repeated !== null) {
        const [first] = repeated.changes;
        const same =
          repeated.clientId === command.clientId &&
          repeated.grantedByAccountId === actor.accountId &&
          first?.startsOnAfter?.getTime() === command.startsOn.getTime() &&
          first.endsOnAfter?.getTime() === command.endsOn.getTime();
        if (!same) throw new HealthPauseError('idempotency_key_reused');
        return { id: repeated.id };
      }
      const now = dependencies.now();
      const dates = { startsOn: command.startsOn, endsOn: command.endsOn };
      const { loaded, outcome } = await decide(transaction, {
        clientId: command.clientId,
        dates,
        current: null,
        now,
      });
      const pause = await transaction.healthPause.create({
        data: {
          clientId: command.clientId,
          subscriptionId: outcome.subscriptionId,
          ...dates,
          note,
          requestKey: command.requestKey,
          grantedByAccountId: actor.accountId,
          createdAt: now,
        },
      });
      await applyHealthPause(transaction, recordNotification, {
        event: 'granted',
        pause,
        current: null,
        loaded,
        outcome,
        tellClient: true,
        actor,
        now,
      });
      return { id: pause.id };
    });
  };

  const applyChange = async (
    transaction: Transaction,
    current: StoredHealthPause,
    next: HealthPauseDates & { note: string | null },
    event: 'changed' | 'ended',
    actor: Actor,
    now: Date,
  ): Promise<void> => {
    const { note, ...dates } = next;
    const { loaded, outcome } = await decide(transaction, {
      clientId: current.clientId,
      dates,
      current,
      now,
    });
    const pause = await transaction.healthPause.update({
      where: { id: current.id },
      data: {
        ...dates,
        note,
        subscriptionId: outcome.subscriptionId,
        version: { increment: 1 },
      },
    });
    await applyHealthPause(transaction, recordNotification, {
      event,
      pause,
      current,
      loaded,
      outcome,
      // A new note is the studio's own business.
      tellClient: !sameDates(current, dates),
      actor,
      now,
    });
  };

  const change = async (
    command: HealthPauseDates & {
      id: string;
      /** Undefined keeps the note she has; null erases it. */
      note?: string | null;
      version: number;
    },
    principal: AuthenticatedPrincipal,
  ): Promise<{ id: string }> => {
    const actor = requireActor(principal);
    return inTransaction(async (transaction) => {
      const current = await lockPause(transaction, command.id);
      const next = {
        startsOn: command.startsOn,
        endsOn: command.endsOn,
        note:
          command.note === undefined ? current.note : cleanNote(command.note),
      };
      // The same change again, or one somebody else already made.
      if (sameDates(current, next) && current.note === next.note) {
        return { id: current.id };
      }
      if (current.version !== command.version) {
        throw new HealthPauseError('health_pause_changed');
      }
      await applyChange(
        transaction,
        current,
        next,
        'changed',
        actor,
        dependencies.now(),
      );
      return { id: current.id };
    });
  };

  /** «Terminar»: yesterday was the last day. Not started yet, it goes away. */
  const end = async (
    command: { id: string; version: number },
    principal: AuthenticatedPrincipal,
  ): Promise<{ id: string }> => {
    const actor = requireActor(principal);
    return inTransaction(async (transaction) => {
      const removed = await transaction.healthPause.findFirst({
        where: { id: command.id, deletedAt: { not: null } },
        select: { id: true },
      });
      if (removed !== null) return removed;
      const current = await lockPause(transaction, command.id);
      const now = dependencies.now();
      const today = boliviaDate(now);
      const yesterday = addCivilDays(today, -1);
      if (current.endsOn.getTime() === yesterday.getTime()) {
        return { id: current.id };
      }
      if (current.endsOn < yesterday) {
        throw new HealthPauseError('health_pause_already_ended');
      }
      if (current.version !== command.version) {
        throw new HealthPauseError('health_pause_changed');
      }
      if (current.startsOn < today) {
        await applyChange(
          transaction,
          current,
          {
            startsOn: current.startsOn,
            endsOn: yesterday,
            note: current.note,
          },
          'ended',
          actor,
          now,
        );
      } else {
        await removeHealthPause(
          transaction,
          recordNotification,
          current,
          actor,
          now,
        );
      }
      return { id: current.id };
    });
  };

  return { grant, change, end };
};
