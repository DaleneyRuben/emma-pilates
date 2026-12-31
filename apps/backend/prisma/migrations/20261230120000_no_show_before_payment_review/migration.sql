-- V07-08 (owner, 2026-12-30): «Faltó» can be marked while the Payment is in
-- review, before the Nutritionist's cost is written at its approval.
ALTER TABLE "booking"."evaluations"
  DROP CONSTRAINT "evaluations_state_check",
  ADD CONSTRAINT "evaluations_state_check" CHECK (
    ("state" = 'booked'
      AND "cancelled_at" IS NULL
      AND "cancelled_by_account_id" IS NULL
      AND "cancellation_cause" IS NULL
      AND ("nutritionist_cost_centavos" IS NULL
        OR "nutritionist_cost_centavos" >= 0))
    OR ("state" = 'cancelled'
      AND "cancelled_at" IS NOT NULL
      AND "cancellation_cause" IS NOT NULL
      AND "cancelled_at" >= "created_at"
      AND ("nutritionist_cost_centavos" IS NULL
        OR "nutritionist_cost_centavos" >= 0)
      AND (
        ("cancellation_cause" = 'payment_expired'
          AND "cancelled_by_account_id" IS NULL)
        OR ("cancellation_cause" <> 'payment_expired'
          AND "cancelled_by_account_id" IS NOT NULL)
      ))
    OR ("state" = 'no_show'
      AND "cancelled_at" IS NULL
      AND "cancelled_by_account_id" IS NULL
      AND "cancellation_cause" IS NULL
      AND (("nutritionist_cost_centavos" IS NULL
          AND "payment_id" IS NOT NULL)
        OR ("nutritionist_cost_centavos" IS NOT NULL
          AND "nutritionist_cost_centavos" >= 0)))
  );
