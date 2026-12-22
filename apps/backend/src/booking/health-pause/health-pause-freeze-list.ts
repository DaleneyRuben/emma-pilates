import { Prisma, type PrismaClient } from '../../generated/prisma/client';
import {
  clientNameAndPhoto,
  clientNameSelect,
} from '../client/client-photo-of';

const select = {
  id: true,
  clientId: true,
  startsOn: true,
  endsOn: true,
  createdAt: true,
  client: clientNameSelect,
  grantedByAccount: { select: { staffMember: { select: { name: true } } } },
  subscription: {
    select: { planNameSnapshot: true, remainingClassAllowance: true },
  },
  changes: {
    orderBy: { changedAt: 'asc' },
    select: { planEndsOnBefore: true, planEndsOnAfter: true },
  },
} satisfies Prisma.HealthPauseSelect;

const civil = (date: Date): string => date.toISOString().slice(0, 10);

type Row = Prisma.HealthPauseGetPayload<{ select: typeof select }>;

// The shape «Pausas» already reads, so 1.6.0 shows it as one more approved
// row. The note is not here: only the health pause's own reads carry it.
const toReview = (row: Row) => ({
  id: row.id,
  kind: 'health' as const,
  clientId: row.clientId,
  ...clientNameAndPhoto(row.client),
  planName: row.subscription.planNameSnapshot,
  remainingClassAllowance: row.subscription.remainingClassAllowance,
  startsOn: civil(row.startsOn),
  endsOn: civil(row.endsOn),
  reason: 'Por salud',
  state: 'approved' as const,
  planEndsOn: civil(row.changes[0].planEndsOnBefore),
  planEndsOnAfter: civil(row.changes.at(-1)!.planEndsOnAfter),
  decidedAt: row.createdAt.toISOString(),
  decidedByName: row.grantedByAccount.staffMember?.name ?? null,
  refusalReason: null,
});

export const listHealthPauseReviews = async (
  prisma: PrismaClient,
  limit: number,
) => {
  const rows = await prisma.healthPause.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: 'desc' },
    take: limit,
    select,
  });
  return rows.map(toReview);
};

export const readHealthPauseReview = async (
  prisma: PrismaClient,
  id: string,
) => {
  const row = await prisma.healthPause.findFirst({
    where: { id, deletedAt: null },
    select,
  });
  return row === null ? null : toReview(row);
};
