-- Staff usability batch, migration 7 of 7 (owner approved 2026-12-09): the
-- seller tells the Administrator a sale was a mistake («¿Te equivocaste?»),
-- with a reason. Voiding stays on the admin web. One live report per
-- Payment; a report sent by mistake is removed with deleted_at (ADR-0086).
CREATE TABLE "booking"."payment_mistake_reports" (
    "id" UUID NOT NULL,
    "payment_id" UUID NOT NULL,
    "reported_by_account_id" UUID NOT NULL,
    "reason" TEXT NOT NULL,
    "reported_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_mistake_reports_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "payment_mistake_reports_reason_check" CHECK (
        char_length(btrim("reason")) BETWEEN 1 AND 500 AND "reason" = btrim("reason")
    )
);

CREATE UNIQUE INDEX "payment_mistake_reports_one_live_per_payment"
    ON "booking"."payment_mistake_reports"("payment_id") WHERE "deleted_at" IS NULL;
CREATE INDEX "payment_mistake_reports_payment_id_idx" ON "booking"."payment_mistake_reports"("payment_id");
CREATE INDEX "payment_mistake_reports_reported_by_account_id_idx" ON "booking"."payment_mistake_reports"("reported_by_account_id");

ALTER TABLE "booking"."payment_mistake_reports" ADD CONSTRAINT "payment_mistake_reports_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "booking"."payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "booking"."payment_mistake_reports" ADD CONSTRAINT "payment_mistake_reports_reported_by_account_id_fkey" FOREIGN KEY ("reported_by_account_id") REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
