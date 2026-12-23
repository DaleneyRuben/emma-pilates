import type { Prisma } from '../../generated/prisma/client';
import { daysOf, type ClosedDays } from './closed-days';

type Reader = Pick<Prisma.TransactionClient, 'studioClosure'>;

/**
 * The days the studio closed and gave back to the Plans, in any Branch: a
 * Plan works in all of them. `asOf` leaves out the closures decided later.
 */
export const readClosedDays = async (
  reader: Reader,
  asOf?: Date,
): Promise<ClosedDays> => {
  const closures = await reader.studioClosure.findMany({
    where: {
      addsDays: true,
      ...(asOf === undefined ? {} : { createdAt: { lte: asOf } }),
    },
    select: { startsOn: true, endsOn: true },
  });
  return new Set(closures.flatMap(daysOf));
};

/** The days one Branch is closed from that day on, whatever the Plans got. */
export const readBranchClosedDays = async (
  reader: Reader,
  branchId: string,
  from: Date,
): Promise<ClosedDays> => {
  const closures = await reader.studioClosure.findMany({
    where: { branchId, endsOn: { gte: from } },
    select: { startsOn: true, endsOn: true },
  });
  return new Set(closures.flatMap(daysOf));
};
