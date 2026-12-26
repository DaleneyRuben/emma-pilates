import type { Prisma } from '../../generated/prisma/client';

type PlanDays = { id: string; startsOn: Date; endsOn: Date };

const civil = (day: Date): string => day.toISOString().slice(0, 10);

/**
 * Gives each Plan its days in one statement: a row at a time would hold the
 * sales for too long.
 */
export const movePlans = async (
  transaction: Pick<Prisma.TransactionClient, '$executeRaw'>,
  plans: readonly PlanDays[],
  now: Date,
): Promise<void> => {
  if (plans.length === 0) return;
  await transaction.$executeRaw`
    UPDATE booking.subscriptions AS s
       SET starts_on = moved.starts_on, ends_on = moved.ends_on,
           updated_at = ${now}
      FROM unnest(${plans.map(({ id }) => id)}::uuid[],
                  ${plans.map(({ startsOn }) => civil(startsOn))}::date[],
                  ${plans.map(({ endsOn }) => civil(endsOn))}::date[])
        AS moved (id, starts_on, ends_on)
     WHERE s.id = moved.id`;
};
