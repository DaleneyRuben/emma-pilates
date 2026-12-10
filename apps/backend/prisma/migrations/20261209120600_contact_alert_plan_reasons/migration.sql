-- Staff usability batch, migration 6 of 7, part 1 (owner approved 2026-12-09):
-- two new «Para contactar» reasons. On its own because a new enum value
-- cannot be used in the transaction that adds it.
ALTER TYPE "booking"."ContactAlertReason" ADD VALUE 'plan_ends_within_5_days';
ALTER TYPE "booking"."ContactAlertReason" ADD VALUE 'plan_expired_not_renewed';
