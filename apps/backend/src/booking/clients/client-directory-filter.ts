import { Prisma, type PrismaClient } from '../../generated/prisma/client';
import type { ClientDirectoryFilter } from './administrator-clients';

const civil = (date: Date): string => date.toISOString().slice(0, 10);

// The same "active" as the Client's own Mi plan and the directory's
// `activeOn`: an active Subscription whose Bolivia date range includes today.
// The date travels as text so the session time zone cannot shift it.
const activeSubscription = (today: Date) => Prisma.sql`EXISTS (
  SELECT 1 FROM booking.subscriptions s
  WHERE s.client_id = c.id AND s.state = 'active'
    AND s.starts_on <= ${civil(today)}::date
    AND s.ends_on >= ${civil(today)}::date)`;

// A paid Plan whose start is still ahead, as the row's `planStartsOn` says.
const subscriptionToStart = (today: Date) => Prisma.sql`EXISTS (
  SELECT 1 FROM booking.subscriptions s
  WHERE s.client_id = c.id AND s.state = 'active' AND NOT s.ended_by_void
    AND s.starts_on > ${civil(today)}::date)`;

const withPlan = (today: Date) =>
  Prisma.sql`(${activeSubscription(today)} OR ${subscriptionToStart(today)})`;

// The renewal reminder's window: her Mi plan says «expiring soon» while 3
// days or fewer remain (client-subscription.ts).
const expiringWindowDays = 3;

// FIX-091 (W8 A): «Por vencer», an active Subscription ending within the
// window.
const expiringSubscription = (today: Date) => Prisma.sql`EXISTS (
  SELECT 1 FROM booking.subscriptions s
  WHERE s.client_id = c.id AND s.state = 'active'
    AND s.starts_on <= ${civil(today)}::date
    AND s.ends_on >= ${civil(today)}::date
    AND s.ends_on <= ${civil(today)}::date + ${expiringWindowDays}::int)`;

// A place she keeps in a class that has not started yet.
const classAhead = (now: Date) => Prisma.sql`EXISTS (
  SELECT 1 FROM booking.bookings b
  JOIN booking.sessions ss ON ss.id = b.session_id
  WHERE b.client_id = c.id AND b.state = 'booked'
    AND ss.state = 'scheduled' AND ss.starts_at > ${now})`;

const anySubscription = Prisma.sql`EXISTS (
  SELECT 1 FROM booking.subscriptions s WHERE s.client_id = c.id)`;

// A reserved place is not hers yet and a lost one is no longer (booking
// ADR-0008).
const liveFounderPlace = Prisma.sql`EXISTS (
  SELECT 1 FROM booking.founder_memberships f
  WHERE f.client_id = c.id AND f.status = 'active' AND f.deleted_at IS NULL)`;

// Follow-up 338b: she asked «Avísame cuando empiece la preventa»; a closed
// Account's request is removed.
export const livePresaleInterest = Prisma.sql`EXISTS (
  SELECT 1 FROM booking.presale_interests p
  WHERE p.client_id = c.id AND p.deleted_at IS NULL)`;

/**
 * Audit V04-7: somebody was told that the preventa started, and nobody who can
 * be told still waits (a disabled Account hears nothing).
 */
export const readPresaleTold = async (
  prisma: PrismaClient,
): Promise<boolean> => {
  const [row] = await prisma.$queryRaw<{ told: boolean }[]>`
    SELECT count(p.notified_at) > 0 AND count(*) FILTER (
      WHERE p.notified_at IS NULL AND a.disabled_at IS NULL) = 0 AS told
    FROM booking.presale_interests p
    JOIN booking.clients c ON c.id = p.client_id
    JOIN system.accounts a ON a.client_id = c.id
    WHERE p.deleted_at IS NULL AND c.deleted_at IS NULL AND NOT a.store_review`;
  return row?.told ?? false;
};

// WEB-040: Clientas › Todas's chips as a condition on the directory's
// `booking.clients c`. `expired` and `none` mirror the row's
// `subscriptionStatus`, and `active` holds a Plan yet to start too; FIX-091's
// «Sin reservar» is a Plan in force with no class ahead of `now`.
export const directoryFilterCondition = (
  filter: ClientDirectoryFilter | undefined,
  today: Date,
  now: Date,
): Prisma.Sql => {
  switch (filter) {
    case 'active':
      return Prisma.sql`AND ${withPlan(today)}`;
    case 'expired':
      return Prisma.sql`AND NOT ${withPlan(today)} AND ${anySubscription}`;
    case 'none':
      return Prisma.sql`AND NOT ${anySubscription}`;
    case 'founder':
      return Prisma.sql`AND ${liveFounderPlace}`;
    case 'expiring':
      return Prisma.sql`AND ${expiringSubscription(today)}`;
    case 'presale':
      return Prisma.sql`AND ${livePresaleInterest}`;
    case 'unbooked':
      return Prisma.sql`AND ${activeSubscription(today)} AND NOT ${classAhead(now)}`;
    default:
      return Prisma.empty;
  }
};
