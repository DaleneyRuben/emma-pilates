import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import { boliviaDate, boliviaInstant } from '../../time/bolivia-time';
import type { BlockDefinition } from './evaluation-rules';
import { occupyingEvaluation } from './paid-evaluation-reschedule';

const minuteMs = 60_000;

/**
 * The Evaluations ahead within a block's hours: those on its own slots, and
 * those kept from the block it replaced, whose slots stay with the old one.
 * While the old one is still listed, until its last day, it counts them; one
 * replaced before its first day is left without days and is never listed.
 */
export const countUpcomingBooked = async (
  database: PrismaClient | Prisma.TransactionClient,
  block: { id: string; nutritionistStaffMemberId: string; branchId: string },
  definition: BlockDefinition,
  now: Date,
): Promise<number> => {
  const booked = await database.evaluation.findMany({
    where: {
      ...occupyingEvaluation,
      slot: {
        endsAt: { gt: now },
        OR: [
          { availabilityBlockId: block.id },
          {
            block: {
              nutritionistStaffMemberId: block.nutritionistStaffMemberId,
              branchId: block.branchId,
              weekday: definition.weekday,
              OR: [
                { effectiveUntil: { lte: boliviaDate(now) } },
                {
                  effectiveUntil: {
                    lte: database.availabilityBlock.fields.effectiveFrom,
                  },
                },
              ],
            },
            startsAt: {
              gte: boliviaInstant(definition.effectiveFrom, 0),
              ...(definition.effectiveUntil === null
                ? {}
                : { lt: boliviaInstant(definition.effectiveUntil, 0) }),
            },
          },
        ],
      },
    },
    select: {
      slot: { select: { availabilityBlockId: true, startsAt: true } },
    },
  });
  return booked.filter(({ slot }) => {
    if (slot.availabilityBlockId === block.id) return true;
    const minutes = minutesOfDay(slot.startsAt);
    return (
      minutes >= definition.startMinutes && minutes < definition.endMinutes
    );
  }).length;
};

const minutesOfDay = (instant: Date): number =>
  (instant.getTime() - boliviaInstant(boliviaDate(instant), 0).getTime()) /
  minuteMs;
