-- Owner's approval, 2026-11-28 («SI APRUEBO»): a payout QR has no last valid
-- day any more, and the Administrator reports a problem with it instead.
-- Expand only: one column becomes nullable, three nullable columns are added.
ALTER TABLE "back_office"."staff_payout_qrs"
  ALTER COLUMN "valid_until" DROP NOT NULL;

ALTER TABLE "back_office"."staff_payout_qrs"
  ADD COLUMN "problem_reported_at" TIMESTAMPTZ(3),
  ADD COLUMN "problem_reason" VARCHAR(140),
  ADD COLUMN "problem_reported_by_account_id" UUID;

ALTER TABLE "back_office"."staff_payout_qrs"
  ADD CONSTRAINT "staff_payout_qrs_problem_reported_by_account_id_fkey"
  FOREIGN KEY ("problem_reported_by_account_id")
  REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "staff_payout_qrs_problem_reported_by_account_id_idx"
  ON "back_office"."staff_payout_qrs"("problem_reported_by_account_id");

-- The report names who and when together.
ALTER TABLE "back_office"."staff_payout_qrs"
  ADD CONSTRAINT "staff_payout_qrs_problem_complete"
  CHECK (("problem_reported_at" IS NULL) = ("problem_reported_by_account_id" IS NULL));
