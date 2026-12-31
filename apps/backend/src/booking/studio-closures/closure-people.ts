import type { Prisma } from '../../generated/prisma/client';
import { reachableDevice } from '../../notifications/push/reachable-device';
import { clientPhotoOf } from '../client/client-photo-of';
import {
  evaluationCancelledByStudioNotice,
  evaluationRescheduleRequiredNotice,
} from '../evaluations/evaluation-notifications';
import type { ClosureOfPlans } from './closure-plans';
import type { ClosureOfPerson } from './closure-notices';
import type { StudioClosureUnreachedDto } from './studio-closure.dto';

type Transaction = Prisma.TransactionClient;

/** Everything a closure has to tell one Client. */
export type PersonToTell = ClosureOfPerson & {
  clientId: string;
  /** What the notices of her Evaluations say: they go out on their own. */
  evaluations: string[];
};

export type PeopleToTell = {
  of(clientId: string): PersonToTell;
  /** Those with a class or an Evaluation first, then those gaining days. */
  all(): PersonToTell[];
};

export const createPeopleToTell = (): PeopleToTell => {
  const people = new Map<string, PersonToTell>();
  return {
    of: (clientId) => {
      const known = people.get(clientId);
      if (known !== undefined) return known;
      const person: PersonToTell = {
        clientId,
        classes: 0,
        guestClass: false,
        waiting: false,
        days: 0,
        guestDays: false,
        evaluations: [],
      };
      people.set(clientId, person);
      return person;
    },
    all: () => [...people.values()],
  };
};

/** Whether the closure itself has something to say to her. */
export const isToldOfClosure = (person: PersonToTell): boolean =>
  person.classes > 0 || person.guestClass || person.waiting || person.days > 0;

/** Adds the days each Client's Plans gain. */
export const addGainedDays = async (
  transaction: Transaction,
  people: PeopleToTell,
  { clients }: ClosureOfPlans,
): Promise<void> => {
  const gaining = clients.flatMap(({ clientId, plans }) =>
    plans
      .filter(({ gained }) => gained > 0)
      .map(({ id, gained }) => ({ clientId, id, gained })),
  );
  const passes = await transaction.guestPass.findMany({
    where: {
      courtesySubscriptionId: { in: gaining.map(({ id }) => id) },
      deletedAt: null,
    },
    select: { courtesySubscriptionId: true, bookingId: true },
  });
  const ofGuest = new Set(passes.map((pass) => pass.courtesySubscriptionId));
  // Who used her guest class has nothing left to use those days on.
  const used = new Set(
    passes
      .filter(({ bookingId }) => bookingId !== null)
      .map((pass) => pass.courtesySubscriptionId),
  );
  for (const { clientId, id, gained } of gaining) {
    if (used.has(id)) continue;
    const person = people.of(clientId);
    if (gained <= person.days) continue;
    person.days = gained;
    person.guestDays = ofGuest.has(id);
  }
};

/** Whom a cancelled Evaluation concerns, and what its own notice says. */
export const readCancelledEvaluation = async (
  transaction: Transaction,
  evaluationId: string,
): Promise<{
  clientId: string;
  text: string;
  nutritionistAccountId: string | undefined;
}> => {
  const evaluation = await transaction.evaluation.findUniqueOrThrow({
    where: { id: evaluationId },
    select: {
      clientId: true,
      slotReleasedAt: true,
      slot: {
        select: {
          startsAt: true,
          nutritionist: { select: { account: { select: { id: true } } } },
        },
      },
    },
  });
  // A paid one waits for another day instead of being cancelled.
  const notice = (
    evaluation.slotReleasedAt === null
      ? evaluationCancelledByStudioNotice
      : evaluationRescheduleRequiredNotice
  )({
    accountId: '',
    evaluationId,
    startsAt: evaluation.slot.startsAt,
    occurredAt: evaluation.slot.startsAt,
  });
  return {
    clientId: evaluation.clientId,
    text: `${notice.title}. ${notice.message}`,
    nutritionistAccountId: evaluation.slot.nutritionist.account?.id,
  };
};

/**
 * Those of them whose phone cannot receive it, in the same order. It asks
 * what the push dispatch asks, so the two always agree.
 */
export const readUnreached = async (
  transaction: Transaction,
  told: readonly { clientId: string; message: string }[],
  at: Date,
): Promise<StudioClosureUnreachedDto[]> => {
  const clients = await transaction.client.findMany({
    where: {
      id: { in: told.map(({ clientId }) => clientId) },
      deletedAt: null,
      NOT: {
        account: {
          devices: {
            some: { ...reachableDevice(at), expoPushToken: { not: null } },
          },
        },
      },
    },
    select: { id: true, name: true, phone: true, profileImageAssetId: true },
  });
  const byId = new Map(clients.map((client) => [client.id, client]));
  return told.flatMap(({ clientId, message }) => {
    const client = byId.get(clientId);
    return client === undefined
      ? []
      : [
          {
            clientId,
            name: client.name,
            phone: client.phone,
            photo: clientPhotoOf(client.profileImageAssetId),
            message,
          },
        ];
  });
};
