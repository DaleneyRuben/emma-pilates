import type { Prisma } from '../../../generated/prisma/client';
import { boliviaInstant } from '../../../time/bolivia-time';

type Transaction = Prisma.TransactionClient;
type Range = {
  nutritionistStaffMemberId: string;
  startsOn: Date;
  endsOn: Date;
};

const dayMinutes = 24 * 60;

// The instants a range of civil days covers in Bolivia, end exclusive.
const window = (range: Range) => ({
  from: boliviaInstant(range.startsOn, 0),
  until: boliviaInstant(range.endsOn, dayMinutes),
});

/** Her booked, unreleased Evaluations still to come in the range. */
export const bookedEvaluationsIn = async (
  transaction: Transaction,
  range: Range,
  now: Date,
): Promise<string[]> => {
  const { from, until } = window(range);
  const rows = await transaction.evaluation.findMany({
    where: {
      state: 'BOOKED',
      slotReleasedAt: null,
      slot: {
        nutritionistStaffMemberId: range.nutritionistStaffMemberId,
        startsAt: { gte: from, lt: until, gt: now },
      },
    },
    orderBy: [{ slot: { startsAt: 'asc' } }, { id: 'asc' }],
    select: { id: true },
  });
  return rows.map((row) => row.id);
};

/** Withdraws her published slots nobody holds in the range. */
export const withdrawFreeSlots = async (
  transaction: Transaction,
  range: Range,
  now: Date,
): Promise<number> => {
  const { from, until } = window(range);
  return transaction.$executeRaw`
    UPDATE booking.evaluation_slots s
       SET state = 'withdrawn', withdrawn_at = ${now}, updated_at = ${now}
     WHERE s.nutritionist_staff_member_id = ${range.nutritionistStaffMemberId}::uuid
       AND s.state = 'published'
       AND s.starts_at >= ${from} AND s.starts_at < ${until}
       AND s.starts_at > ${now}
       AND NOT EXISTS (
         SELECT 1 FROM booking.evaluations e
          WHERE e.evaluation_slot_id = s.id AND e.state = 'booked'
            AND e.slot_released_at IS NULL)`;
};
