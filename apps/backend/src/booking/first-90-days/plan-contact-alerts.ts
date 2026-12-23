export type PlanAlertReason =
  'plan_ends_within_5_days' | 'plan_expired_not_renewed';

export type ClientPlanState = {
  // End Date of her latest real Plan; a renewal moves it.
  latestEndsOn: Date;
  // The Bolivia day each reason last opened for her, if ever.
  lastOpenedOn: Record<PlanAlertReason, Date | null>;
  // Her open, uncontacted plan alerts.
  open: PlanAlertReason[];
};

const day = 24 * 60 * 60 * 1_000;
const aheadDays = 5;
const expiredDays = 30;

const addDays = (date: Date, days: number) =>
  new Date(date.getTime() + days * day);

/** Whether a reason is true of a Plan that ends on `endsOn`. */
export const planReasonHolds = (
  reason: PlanAlertReason,
  endsOn: Date,
  today: Date,
): boolean =>
  reason === 'plan_ends_within_5_days'
    ? endsOn >= today && endsOn <= addDays(today, aheadDays)
    : endsOn < today && endsOn >= addDays(today, -expiredDays);

// Staff usability 4.1 (owner, 2026-12-05): each Plan opens «vence pronto»
// once in its last 5 days, and «vencido sin renovar» once after it ends,
// for 30 days. A renewal withdraws what no longer holds.
export const planAlertChanges = (
  state: ClientPlanState,
  today: Date,
): { open: PlanAlertReason[]; withdraw: PlanAlertReason[] } => {
  const holds = (reason: PlanAlertReason) =>
    planReasonHolds(reason, state.latestEndsOn, today);
  const since: Record<PlanAlertReason, Date> = {
    plan_ends_within_5_days: addDays(state.latestEndsOn, -aheadDays),
    plan_expired_not_renewed: addDays(state.latestEndsOn, 1),
  };
  const reasons = Object.keys(since) as PlanAlertReason[];
  return {
    open: reasons.filter((reason) => {
      const last = state.lastOpenedOn[reason];
      return holds(reason) && (last === null || last < since[reason]);
    }),
    withdraw: state.open.filter((reason) => !holds(reason)),
  };
};
