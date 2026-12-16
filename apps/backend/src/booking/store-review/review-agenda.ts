import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '../../generated/prisma/client';
import { clientPrincipal } from '../../system-identity/authentication/acting-principals';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import { PrismaBookingCommands } from '../commands/prisma-booking-commands';
import { readBookingWindowDays } from '../studio-settings/prisma-studio-settings';
import { isBeyondBookingWindow } from '../studio-settings/studio-settings';
import { createPrismaEvaluationCommands } from '../evaluations/prisma-evaluation-commands';
import { reviewFreePlaces } from './review-studio';

// AFT-039: the review agenda always has people. The fictitious Clients book
// the review classes and Evaluations themselves, through the Client's own
// commands, so every rule a real booking follows holds here too.
export const reviewAgendaDays = 14;

type Person = { id: string; clientId: string };

const dayMilliseconds = 24 * 60 * 60 * 1_000;

// Two to four people a class, never fewer than three free places. The count
// follows the Session's own id, so it stays put as the days go by.
const wanted = (sessionId: string, capacity: number): number =>
  Math.max(
    0,
    Math.min(
      2 + (Number.parseInt(sessionId.slice(-4), 16) % 3),
      capacity - reviewFreePlaces,
    ),
  );

// A rule that says no (already booked at that hour, her Evaluation used) is
// left for the next pass; a database failure is not a refusal.
const refusedByRule = (error: unknown): boolean =>
  !(error instanceof Error && error.name.startsWith('PrismaClient'));

const rotated = <T>(items: readonly T[], start: number): T[] =>
  items.map((_, offset) => items[(start + offset) % items.length]);

export const fillReviewClasses = async (
  prisma: PrismaClient,
  input: { branchId: string; now: Date; people: readonly Person[] },
): Promise<{ booked: number; refused: number }> => {
  const sessions = await prisma.session.findMany({
    where: {
      branchId: input.branchId,
      state: 'SCHEDULED',
      startsAt: {
        gt: input.now,
        lt: new Date(input.now.getTime() + reviewAgendaDays * dayMilliseconds),
      },
    },
    orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      startsAt: true,
      capacity: true,
      bookings: { where: { state: 'BOOKED' }, select: { clientId: true } },
    },
  });
  const commands = new PrismaBookingCommands(prisma, () => input.now);
  const windowDays = await readBookingWindowDays(prisma);
  let booked = 0;
  let refused = 0;
  for (const [index, session] of sessions.entries()) {
    // A Client cannot book past the Booking Window; a later pass fills it.
    if (isBeyondBookingWindow(session.startsAt, input.now, windowDays)) break;
    const taken = new Set(session.bookings.map((row) => row.clientId));
    let missing = wanted(session.id, session.capacity) - taken.size;
    for (const person of rotated(input.people, index)) {
      if (missing <= 0) break;
      if (taken.has(person.clientId)) continue;
      try {
        await commands.create(
          { sessionId: session.id },
          clientPrincipal(person),
        );
        booked += 1;
        missing -= 1;
      } catch (error) {
        if (!refusedByRule(error)) throw error;
        refused += 1;
      }
    }
  }
  return { booked, refused };
};

// One Evaluation a day while a fictitious Client still has her included one;
// the other slots of the day stay free for the reviewer.
export const fillReviewEvaluations = async (
  prisma: PrismaClient,
  input: { branchId: string; now: Date; people: readonly Person[] },
): Promise<{ booked: number }> => {
  const today = boliviaDate(input.now);
  const slots = await prisma.evaluationSlot.findMany({
    where: {
      branchId: input.branchId,
      state: 'PUBLISHED',
      startsAt: {
        gt: new Date(input.now.getTime() + 60 * 60 * 1_000),
        lt: new Date(input.now.getTime() + reviewAgendaDays * dayMilliseconds),
      },
    },
    orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      startsAt: true,
      evaluations: { where: { state: 'BOOKED' }, select: { id: true } },
    },
  });
  const days = new Map<number, typeof slots>();
  for (const slot of slots) {
    const key = boliviaDate(slot.startsAt).getTime();
    days.set(key, [...(days.get(key) ?? []), slot]);
  }
  const evaluations = createPrismaEvaluationCommands(prisma, {
    now: () => input.now,
  });
  let booked = 0;
  for (const [key, daySlots] of days) {
    if (key > addCivilDays(today, reviewAgendaDays).getTime()) continue;
    if (daySlots.some((slot) => slot.evaluations.length > 0)) continue;
    for (const person of rotated(input.people, booked)) {
      try {
        await evaluations.bookEvaluation(
          daySlots[0].id,
          clientPrincipal(person),
          randomUUID(),
        );
        booked += 1;
        break;
      } catch (error) {
        // Her included Evaluation is used, or her Plan does not cover the day.
        if (!refusedByRule(error)) throw error;
      }
    }
  }
  return { booked };
};
