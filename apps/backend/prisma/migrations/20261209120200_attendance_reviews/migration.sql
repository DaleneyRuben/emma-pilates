-- Staff usability batch, migration 3 of 7 (owner approved 2026-12-09): a
-- Session whose Trainer marked someone attended while the front desk marked
-- no arrival opens a review. The Administrator answers «Sí vino»
-- (someone_attended, full pay) or «No vino» (nobody_attended, half pay).
-- One live review per Session; a review no longer needed, or an answer given
-- by mistake, is removed with deleted_at (ADR-0086) and a new one opens.
CREATE TABLE "back_office"."attendance_reviews" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "opened_at" TIMESTAMPTZ(3) NOT NULL,
    "answer" TEXT,
    "decided_by_account_id" UUID,
    "decided_at" TIMESTAMPTZ(3),
    "deleted_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "attendance_reviews_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "attendance_reviews_answer_complete" CHECK (
        ("answer" IS NULL AND "decided_by_account_id" IS NULL AND "decided_at" IS NULL)
        OR ("answer" IN ('someone_attended', 'nobody_attended')
            AND "decided_by_account_id" IS NOT NULL AND "decided_at" IS NOT NULL)
    )
);

CREATE UNIQUE INDEX "attendance_reviews_one_live_per_session"
    ON "back_office"."attendance_reviews"("session_id") WHERE "deleted_at" IS NULL;
CREATE INDEX "attendance_reviews_session_id_idx" ON "back_office"."attendance_reviews"("session_id");
CREATE INDEX "attendance_reviews_decided_by_account_id_idx" ON "back_office"."attendance_reviews"("decided_by_account_id");

ALTER TABLE "back_office"."attendance_reviews" ADD CONSTRAINT "attendance_reviews_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "booking"."sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "back_office"."attendance_reviews" ADD CONSTRAINT "attendance_reviews_decided_by_account_id_fkey" FOREIGN KEY ("decided_by_account_id") REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
