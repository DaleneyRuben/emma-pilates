// Booking ADR-0015: why observing a Payment, or regularizing it, was refused.
export type ObservationErrorCode =
  | 'observation_reason_required'
  | 'payment_not_found'
  | 'payment_not_observable'
  | 'payment_already_observed'
  | 'payment_not_observed'
  | 'regularization_pending_exists'
  | 'regularization_not_pending';

const statuses: Record<ObservationErrorCode, number> = {
  observation_reason_required: 400,
  payment_not_found: 404,
  payment_not_observable: 409,
  payment_already_observed: 409,
  payment_not_observed: 409,
  regularization_pending_exists: 409,
  regularization_not_pending: 409,
};

export class ObservationError extends Error {
  readonly status: number;

  constructor(readonly code: ObservationErrorCode) {
    super(code);
    this.name = 'ObservationError';
    this.status = statuses[code];
  }
}

export const observationReasonMaxLength = 300;

// The Client reads the reason as written: trimmed, one space between words,
// 1 to 300 characters (the same rule as a void's reason).
export const normalizeObservationReason = (reason: string): string => {
  const trimmed = reason.trim().replace(/\s+/g, ' ');
  if (trimmed.length === 0 || trimmed.length > observationReasonMaxLength) {
    throw new ObservationError('observation_reason_required');
  }
  return trimmed;
};
