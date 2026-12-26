import type { ClientPhotoRef } from '../client/client-photo-of';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate } from '../../time/bolivia-time';
import { requireOperations } from '../administration/administration-errors';
import {
  hasBookedSince,
  isWithinFirstNinetyDays,
  type ContactAlertReason,
} from './first-90-days-alerts';
import { planReasonHolds, type PlanAlertReason } from './plan-contact-alerts';

export type OpenContactAlert = {
  clientId: string;
  name: string;
  photo: ClientPhotoRef;
  phone: string | null;
  startedOn: Date;
  /** Her first 90 days count from here: paused days are left out. */
  countsFrom?: Date;
  /** The first day of the plans that cover her today without a gap. */
  coveredSince: Date | null;
  // End Date of her latest real Plan, for the plan reasons' copy.
  planEndsOn: Date | null;
  /** Classes she can still book on what has not ended, extra ones too. */
  classesLeft: number;
  promotionsRefused: boolean;
  reason: ContactAlertReason;
  openedAt: Date;
  bookedAt: Date[];
};

export type ContactAlertItem = {
  clientId: string;
  name: string;
  photo: ClientPhotoRef;
  phone: string | null;
  startedOn: Date;
  /** Still in her first 90 days. */
  isNew: boolean;
  planEndsOn: Date | null;
  classesLeft: number;
  promotionsRefused: boolean;
  reasons: ContactAlertReason[];
};

const planReasons: ContactAlertReason[] = [
  'plan_ends_within_5_days',
  'plan_expired_not_renewed',
];

const isPlanReason = (reason: ContactAlertReason): reason is PlanAlertReason =>
  planReasons.includes(reason);

const isNew = (row: OpenContactAlert, today: Date): boolean =>
  isWithinFirstNinetyDays(row.countsFrom ?? row.startedOn, today);

// Of the first-90-days reasons, this one holds later too, on the plans it was
// opened on.
const stoppedComing = (row: OpenContactAlert): boolean =>
  row.reason === 'no_booking_7_days' &&
  row.coveredSince !== null &&
  boliviaDate(row.openedAt) >= row.coveredSince;

// A renewal or a voided sale answers a plan reason at once, before the next sweep withdraws it.
const stillHolds = (row: OpenContactAlert, today: Date): boolean =>
  isPlanReason(row.reason)
    ? row.planEndsOn !== null &&
      planReasonHolds(row.reason, row.planEndsOn, today)
    : isNew(row, today) || stoppedComing(row);

export const visibleContactAlerts = (
  rows: OpenContactAlert[],
  today: Date,
): ContactAlertItem[] => {
  const byClient = new Map<string, OpenContactAlert[]>();
  for (const row of rows) {
    if (!stillHolds(row, today)) continue;
    const list = byClient.get(row.clientId) ?? [];
    list.push(row);
    byClient.set(row.clientId, list);
  }

  return [...byClient.values()]
    .flatMap((alerts) => {
      const byOpening = [...alerts].sort(
        (left, right) => left.openedAt.getTime() - right.openedAt.getTime(),
      );
      // A booking answers the first-90-days reasons open by then, never a later
      // one nor a plan's end (staff usability 4.1).
      const sorted = byOpening.filter(
        (row) =>
          isPlanReason(row.reason) ||
          !hasBookedSince(row.openedAt, row.bookedAt),
      );
      const first = sorted[0];
      if (first === undefined) return [];
      return [
        {
          clientId: first.clientId,
          name: first.name,
          photo: first.photo,
          phone: first.phone,
          startedOn: first.startedOn,
          isNew: isNew(first, today),
          planEndsOn: first.planEndsOn,
          classesLeft: first.classesLeft,
          promotionsRefused: first.promotionsRefused,
          reasons: sorted.map((alert) => alert.reason),
          oldestOpenedAt: first.openedAt,
        },
      ];
    })
    .sort(
      (left, right) =>
        left.oldestOpenedAt.getTime() - right.oldestOpenedAt.getTime(),
    )
    .map((item) => ({
      clientId: item.clientId,
      name: item.name,
      photo: item.photo,
      phone: item.phone,
      startedOn: item.startedOn,
      isNew: item.isNew,
      planEndsOn: item.planEndsOn,
      classesLeft: item.classesLeft,
      promotionsRefused: item.promotionsRefused,
      reasons: item.reasons,
    }));
};

type ListContactAlertsDependencies = {
  now: () => Date;
  today: (instant: Date) => Date;
  findOpen(): Promise<OpenContactAlert[]>;
  /**
   * Clients «Compras sin terminar» or «Primera clase» show, one list each, or
   * contacted about a purchase in the last seven days.
   */
  onAnotherList?: () => Promise<ReadonlySet<string>>;
};

export const listContactAlerts = async (
  principal: AuthenticatedPrincipal,
  dependencies: ListContactAlertsDependencies,
): Promise<{ items: ContactAlertItem[]; totalItems: number }> => {
  requireOperations(principal);
  const [open, elsewhere] = await Promise.all([
    dependencies.findOpen(),
    dependencies.onAnotherList?.() ?? new Set<string>(),
  ]);
  const items = visibleContactAlerts(
    open,
    dependencies.today(dependencies.now()),
  ).filter((item) => !elsewhere.has(item.clientId));
  return { items, totalItems: items.length };
};
