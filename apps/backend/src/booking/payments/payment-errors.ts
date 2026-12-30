export type PaymentRuleCode =
  | 'client_not_found'
  | 'subscription_not_expired'
  | 'purchase_intent_open_exists'
  | 'purchase_intent_expired'
  | 'purchase_intent_not_open'
  | 'purchase_intent_not_found'
  | 'payment_pending_exists'
  | 'payment_not_pending'
  | 'payment_not_found'
  | 'payment_receipt_not_ready'
  | 'payment_receipt_invalid_owner'
  | 'payment_receipt_required'
  | 'credit_insufficient'
  | 'plan_not_purchasable'
  | 'opening_date_not_set'
  | 'branch_not_assigned'
  | 'referral_code_invalid'
  | 'referral_self_reference'
  | 'idempotency_key_reused'
  | 'payment_confirmation_conflict'
  | 'courtesy_end_date_invalid'
  | 'start_date_out_of_window'
  | 'start_date_before_booked_class'
  | 'future_subscription_exists'
  | 'freeze_not_allowed'
  | 'freeze_start_in_past'
  | 'freeze_outside_term'
  | 'freeze_already_decided'
  | 'freeze_not_requested'
  | 'freeze_next_plan_paused'
  | 'invalid_civil_date'
  | 'price_changed';

const statuses: Record<PaymentRuleCode, number> = {
  client_not_found: 404,
  subscription_not_expired: 409,
  purchase_intent_open_exists: 409,
  purchase_intent_expired: 409,
  purchase_intent_not_open: 409,
  purchase_intent_not_found: 404,
  payment_pending_exists: 409,
  payment_not_pending: 409,
  payment_not_found: 404,
  payment_receipt_not_ready: 409,
  payment_receipt_invalid_owner: 403,
  payment_receipt_required: 409,
  credit_insufficient: 409,
  plan_not_purchasable: 409,
  opening_date_not_set: 409,
  branch_not_assigned: 403,
  referral_code_invalid: 400,
  referral_self_reference: 400,
  idempotency_key_reused: 409,
  payment_confirmation_conflict: 409,
  courtesy_end_date_invalid: 400,
  start_date_out_of_window: 400,
  start_date_before_booked_class: 409,
  future_subscription_exists: 409,
  freeze_not_allowed: 409,
  freeze_start_in_past: 409,
  freeze_outside_term: 409,
  freeze_already_decided: 409,
  freeze_not_requested: 409,
  freeze_next_plan_paused: 409,
  invalid_civil_date: 400,
  price_changed: 409,
};

export class PaymentRuleError extends Error {
  readonly status: number;

  constructor(
    readonly code: PaymentRuleCode,
    message: string,
    /** Members the problem carries beside the code (RFC 9457 § 3.2). */
    readonly extensions: Readonly<Record<string, string | number>> = {},
  ) {
    super(message);
    this.name = 'PaymentRuleError';
    this.status = statuses[code];
  }
}

/** A review tells a next plan already queued as a conflict of its own. */
export const conflictIfQueued = <Result>(allocate: () => Result): Result => {
  try {
    return allocate();
  } catch (error) {
    if (
      error instanceof PaymentRuleError &&
      error.code === 'future_subscription_exists'
    ) {
      throw new PaymentRuleError(
        'payment_confirmation_conflict',
        'The Client already has a future Subscription',
      );
    }
    throw error;
  }
};
