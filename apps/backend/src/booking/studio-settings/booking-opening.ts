import type { Prisma } from '../../generated/prisma/client';

export type BookingOpening = {
  /** Whether Clients see the classes and anybody can book one. */
  open: boolean;
  openingDate: Date | null;
};

/**
 * Booking ADR-0022 (owner, 2026-12-23): while the Opening Date is ahead the
 * schedule is the team's only. It opens by itself that day, Bolivia time, and
 * a date set later does not close it again: a day that was ahead when it was
 * set and then arrived has opened the studio for good. No date, no closure.
 */
export const readBookingOpening = async (
  client: Pick<Prisma.TransactionClient, '$queryRaw'>,
  now: Date,
): Promise<BookingOpening> => {
  const [row] = await client.$queryRaw<BookingOpening[]>`
    WITH today AS (
      SELECT (${now}::timestamptz AT TIME ZONE 'America/La_Paz')::date AS day
    ), current AS (
      SELECT opening_date
        FROM booking.studio_settings_versions
       ORDER BY version DESC
       LIMIT 1
    )
    SELECT current.opening_date AS "openingDate",
           current.opening_date IS NULL
             OR current.opening_date <= today.day
             OR EXISTS (
               SELECT 1
                 FROM booking.studio_settings_versions AS set
                 JOIN booking.studio_settings_versions AS after
                   ON after.version = set.version + 1
                WHERE set.opening_date >
                        (set.created_at AT TIME ZONE 'America/La_Paz')::date
                  AND set.opening_date <=
                        (after.created_at AT TIME ZONE 'America/La_Paz')::date
             ) AS open
      FROM current, today`;
  if (row === undefined) throw new Error('Studio Settings have no version');
  return row;
};
