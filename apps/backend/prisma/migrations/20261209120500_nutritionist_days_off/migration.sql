-- Staff usability batch, migration 5 of 7 (owner approved 2026-12-09): the
-- Nutritionist's «Días libres». Days without Evaluations are approved at
-- once; days with Evaluations stay pending until an Administrator or the
-- Coordinator approves (the Evaluations are cancelled) or rejects them. A day
-- off withdrawn later keeps its row with ended_at (ADR-0086).
CREATE TABLE "booking"."nutritionist_days_off" (
    "id" UUID NOT NULL,
    "nutritionist_staff_member_id" UUID NOT NULL,
    "starts_on" DATE NOT NULL,
    "ends_on" DATE NOT NULL,
    "reason" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "requested_by_account_id" UUID NOT NULL,
    "decided_by_account_id" UUID,
    "decided_at" TIMESTAMPTZ(3),
    "rejection_reason" TEXT,
    "ended_at" TIMESTAMPTZ(3),
    "ended_by_account_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "nutritionist_days_off_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "nutritionist_days_off_range_check" CHECK ("ends_on" >= "starts_on"),
    CONSTRAINT "nutritionist_days_off_reason_check" CHECK (
        char_length(btrim("reason")) BETWEEN 1 AND 200 AND "reason" = btrim("reason")
    ),
    CONSTRAINT "nutritionist_days_off_state_fields_check" CHECK (
        ("state" = 'pending' AND "decided_by_account_id" IS NULL AND "decided_at" IS NULL AND "rejection_reason" IS NULL)
        OR ("state" = 'approved' AND "decided_at" IS NOT NULL AND "rejection_reason" IS NULL)
        OR ("state" = 'rejected' AND "decided_by_account_id" IS NOT NULL AND "decided_at" IS NOT NULL
            AND "rejection_reason" IS NOT NULL
            AND char_length(btrim("rejection_reason")) BETWEEN 1 AND 300
            AND "rejection_reason" = btrim("rejection_reason"))
    ),
    CONSTRAINT "nutritionist_days_off_end_complete" CHECK (
        ("ended_at" IS NULL) = ("ended_by_account_id" IS NULL)
    )
);

CREATE INDEX "nutritionist_days_off_staff_range_idx"
    ON "booking"."nutritionist_days_off"("nutritionist_staff_member_id", "starts_on", "ends_on");
CREATE INDEX "nutritionist_days_off_state_idx" ON "booking"."nutritionist_days_off"("state", "created_at", "id");
CREATE INDEX "nutritionist_days_off_requested_by_account_id_idx" ON "booking"."nutritionist_days_off"("requested_by_account_id");
CREATE INDEX "nutritionist_days_off_decided_by_account_id_idx" ON "booking"."nutritionist_days_off"("decided_by_account_id");
CREATE INDEX "nutritionist_days_off_ended_by_account_id_idx" ON "booking"."nutritionist_days_off"("ended_by_account_id");

ALTER TABLE "booking"."nutritionist_days_off" ADD CONSTRAINT "nutritionist_days_off_nutritionist_staff_member_id_fkey" FOREIGN KEY ("nutritionist_staff_member_id") REFERENCES "booking"."staff_members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "booking"."nutritionist_days_off" ADD CONSTRAINT "nutritionist_days_off_requested_by_account_id_fkey" FOREIGN KEY ("requested_by_account_id") REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "booking"."nutritionist_days_off" ADD CONSTRAINT "nutritionist_days_off_decided_by_account_id_fkey" FOREIGN KEY ("decided_by_account_id") REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "booking"."nutritionist_days_off" ADD CONSTRAINT "nutritionist_days_off_ended_by_account_id_fkey" FOREIGN KEY ("ended_by_account_id") REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
