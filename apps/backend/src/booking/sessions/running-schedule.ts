import type { Prisma } from '../../generated/prisma/client';

/**
 * A series that still has a day from `today` on. One changed or ended from
 * its first class keeps no day at all (V06-11): it runs nowhere, even while
 * that first day is still ahead.
 */
export const runningSchedule = (
  client: Pick<Prisma.TransactionClient, 'sessionSchedule'>,
  today: Date,
): Prisma.SessionScheduleWhereInput => ({
  OR: [
    { effectiveUntil: null },
    {
      AND: [
        { effectiveUntil: { gt: today } },
        {
          effectiveUntil: { gt: client.sessionSchedule.fields.effectiveFrom },
        },
      ],
    },
  ],
});
