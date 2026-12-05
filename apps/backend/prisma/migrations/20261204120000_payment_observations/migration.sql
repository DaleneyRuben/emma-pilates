-- Booking ADR-0015 (item 14, follow-up 331; the owner approved the schema on
-- 2026-12-04, «Lo apruebo»): an Administrator observes a confirmed Plan
-- transfer whose money did not reach the bank, and the Client regularizes it
-- with a new receipt. Additive only: two tables. The payments table, its
-- trigger and its checks are untouched; nothing is backfilled.

-- At most one live Observation per Payment. An ended one stays, with who
-- ended it and why: a regularization approved, or the sale voided (ADR-0086).
CREATE TABLE "booking"."payment_observations" (
    "id" UUID NOT NULL,
    "payment_id" UUID NOT NULL,
    "observed_by_account_id" UUID NOT NULL,
    "observed_at" TIMESTAMPTZ(3) NOT NULL,
    "reason" TEXT NOT NULL,
    "ended_at" TIMESTAMPTZ(3),
    "ended_by_account_id" UUID,
    "end_cause" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "payment_observations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "payment_observations_reason_check" CHECK (
        char_length(btrim("reason")) BETWEEN 1 AND 300 AND "reason" = btrim("reason")
    ),
    CONSTRAINT "payment_observations_end_complete" CHECK (
        ("ended_at" IS NULL AND "ended_by_account_id" IS NULL AND "end_cause" IS NULL)
        OR ("ended_at" IS NOT NULL AND "ended_by_account_id" IS NOT NULL AND "end_cause" IN ('regularized', 'voided'))
    )
);

CREATE INDEX "payment_observations_payment_id_idx" ON "booking"."payment_observations"("payment_id");
CREATE INDEX "payment_observations_observed_by_account_id_idx" ON "booking"."payment_observations"("observed_by_account_id");
CREATE INDEX "payment_observations_ended_by_account_id_idx" ON "booking"."payment_observations"("ended_by_account_id");
CREATE UNIQUE INDEX "payment_observations_one_live_per_payment"
    ON "booking"."payment_observations"("payment_id") WHERE "ended_at" IS NULL;

ALTER TABLE "booking"."payment_observations" ADD CONSTRAINT "payment_observations_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "booking"."payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "booking"."payment_observations" ADD CONSTRAINT "payment_observations_observed_by_account_id_fkey" FOREIGN KEY ("observed_by_account_id") REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "booking"."payment_observations" ADD CONSTRAINT "payment_observations_ended_by_account_id_fkey" FOREIGN KEY ("ended_by_account_id") REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- One row per receipt the Client sends for an observed Payment; at most one
-- pending per Observation. A rejected one keeps its reason, which she reads.
CREATE TABLE "booking"."payment_regularizations" (
    "id" UUID NOT NULL,
    "observation_id" UUID NOT NULL,
    "receipt_image_asset_id" UUID NOT NULL,
    "submitted_by_account_id" UUID NOT NULL,
    "submitted_at" TIMESTAMPTZ(3) NOT NULL,
    "state" TEXT NOT NULL,
    "decided_by_account_id" UUID,
    "decided_at" TIMESTAMPTZ(3),
    "rejection_reason" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "payment_regularizations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "payment_regularizations_state_fields_check" CHECK (
        ("state" = 'pending' AND "decided_by_account_id" IS NULL AND "decided_at" IS NULL AND "rejection_reason" IS NULL)
        OR ("state" = 'approved' AND "decided_by_account_id" IS NOT NULL AND "decided_at" IS NOT NULL AND "rejection_reason" IS NULL)
        OR ("state" = 'rejected' AND "decided_by_account_id" IS NOT NULL AND "decided_at" IS NOT NULL
            AND "rejection_reason" IS NOT NULL
            AND char_length(btrim("rejection_reason")) BETWEEN 1 AND 300
            AND "rejection_reason" = btrim("rejection_reason"))
    )
);

CREATE UNIQUE INDEX "payment_regularizations_receipt_image_asset_id_key" ON "booking"."payment_regularizations"("receipt_image_asset_id");
CREATE INDEX "payment_regularizations_observation_id_idx" ON "booking"."payment_regularizations"("observation_id");
CREATE INDEX "payment_regularizations_submitted_by_account_id_idx" ON "booking"."payment_regularizations"("submitted_by_account_id");
CREATE INDEX "payment_regularizations_decided_by_account_id_idx" ON "booking"."payment_regularizations"("decided_by_account_id");
CREATE INDEX "payment_regularizations_state_submitted_at_id_idx" ON "booking"."payment_regularizations"("state", "submitted_at", "id");
CREATE UNIQUE INDEX "payment_regularizations_one_pending_per_observation"
    ON "booking"."payment_regularizations"("observation_id") WHERE "state" = 'pending';

ALTER TABLE "booking"."payment_regularizations" ADD CONSTRAINT "payment_regularizations_observation_id_fkey" FOREIGN KEY ("observation_id") REFERENCES "booking"."payment_observations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "booking"."payment_regularizations" ADD CONSTRAINT "payment_regularizations_receipt_image_asset_id_fkey" FOREIGN KEY ("receipt_image_asset_id") REFERENCES "system"."image_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "booking"."payment_regularizations" ADD CONSTRAINT "payment_regularizations_submitted_by_account_id_fkey" FOREIGN KEY ("submitted_by_account_id") REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "booking"."payment_regularizations" ADD CONSTRAINT "payment_regularizations_decided_by_account_id_fkey" FOREIGN KEY ("decided_by_account_id") REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
