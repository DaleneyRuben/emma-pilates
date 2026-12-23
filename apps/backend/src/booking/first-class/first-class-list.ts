import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import type { ClientPhotoRef } from '../client/client-photo-of';

/** Somebody leaves the list this many days after that class. */
export const listedDays = 30;

/** How a class was covered: only the first two are ever listed. */
export type FirstClassOrigin = 'guest' | 'single_class';

/** A class with its attendance marked. */
export type MarkedClass = {
  startsAt: Date;
  attended: boolean;
  /**
   * `other`: a Plan of several classes, or a sale that was voided. `courtesy`:
   * free access, which never counts.
   */
  origin: FirstClassOrigin | 'other' | 'courtesy';
  /** Who invited a guest. */
  hostName: string | null;
  classTypeName: string;
  trainerName: string;
};

type Person = {
  clientId: string;
  name: string;
  photo: ClientPhotoRef;
  phone: string | null;
};

export type FirstClassCandidate = Person & {
  /** Every class with its attendance marked, the oldest first. */
  classes: readonly MarkedClass[];
  /** A Plan of several classes, also while its transfer is in review. */
  boughtPlan: boolean;
  /** Booked, and its attendance is not marked yet. */
  hasUpcomingClass: boolean;
  /** The last time the team wrote, from any list or from the file. */
  lastContactedAt: Date | null;
  paused: boolean;
  /** «Compras sin terminar» has a more precise message. */
  onAnotherList: boolean;
};

export type FirstClassItem = Person &
  Omit<MarkedClass, 'origin'> & { origin: FirstClassOrigin };

export type FirstClassList = {
  /** «Faltaron a su primera clase». */
  missed: FirstClassItem[];
  /** «Vinieron y no compraron un plan». */
  came: FirstClassItem[];
  /** Who came for the first time this month. */
  month: { came: number; bought: number; withoutPlan: number };
};

const toItem = (
  candidate: FirstClassCandidate,
  today: Date,
): FirstClassItem | null => {
  // Until somebody comes, the class to talk about is the last one missed.
  const shown =
    candidate.classes.find((marked) => marked.attended) ??
    candidate.classes.at(-1);
  if (shown === undefined) return null;
  const { origin, ...marked } = shown;
  if (origin === 'other' || origin === 'courtesy') return null;
  if (
    candidate.boughtPlan ||
    candidate.paused ||
    candidate.onAnotherList ||
    (!marked.attended && candidate.hasUpcomingClass) ||
    (candidate.lastContactedAt !== null &&
      candidate.lastContactedAt >= marked.startsAt) ||
    boliviaDate(marked.startsAt) < addCivilDays(today, -listedDays)
  ) {
    return null;
  }
  const { clientId, name, photo, phone } = candidate;
  return { clientId, name, photo, phone, ...marked, origin };
};

/** The first day of that month. */
export const monthStart = (civilDate: Date): Date =>
  new Date(Date.UTC(civilDate.getUTCFullYear(), civilDate.getUTCMonth(), 1));

const monthOf = (civilDate: Date): string =>
  civilDate.toISOString().slice(0, 7);

const newestFirst = (left: FirstClassItem, right: FirstClassItem): number =>
  right.startsAt.getTime() - left.startsAt.getTime() ||
  left.name.localeCompare(right.name, 'es');

/** «Primera clase»: from the first class to the first Plan. */
export const firstClassList = (
  candidates: readonly FirstClassCandidate[],
  today: Date,
): FirstClassList => {
  const items = candidates
    .flatMap((candidate) => toItem(candidate, today) ?? [])
    .sort(newestFirst);
  const newcomers = candidates.filter((candidate) => {
    const first = candidate.classes.find((marked) => marked.attended);
    return (
      first !== undefined &&
      first.origin !== 'courtesy' &&
      (first.origin !== 'other' || candidate.boughtPlan) &&
      monthOf(boliviaDate(first.startsAt)) === monthOf(today)
    );
  });
  const bought = newcomers.filter((candidate) => candidate.boughtPlan).length;
  return {
    missed: items.filter((item) => !item.attended),
    came: items.filter((item) => item.attended),
    month: {
      came: newcomers.length,
      bought,
      withoutPlan: newcomers.length - bought,
    },
  };
};
