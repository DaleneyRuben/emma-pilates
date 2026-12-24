import type { Prisma } from '../../generated/prisma/client';

/** A health pause in force on that day: nobody writes to her (ADR-0017). */
export const pausedOn = (day: Date) =>
  ({
    deletedAt: null,
    startsOn: { lte: day },
    endsOn: { gte: day },
  }) satisfies Prisma.HealthPauseWhereInput;
