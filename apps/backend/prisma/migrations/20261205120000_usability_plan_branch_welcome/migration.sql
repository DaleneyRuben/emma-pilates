-- Booking ADR-0016 and the client usability batch (PR 442; the owner approved
-- the schema on 2026-12-05). Additive only: nothing is dropped or deleted.
-- The Weekly Cap columns, including the Subscription and Payment snapshots,
-- stay in place, unread, until a later release removes them.

-- A Plan's advice, never enforced: copied from today's cap, so the 60- and
-- 90-day Plans keep recommending 3 or 4 and the 30-day Plans none.
ALTER TABLE "booking"."plans"
ADD COLUMN "recommended_weekly_classes" SMALLINT,
ADD COLUMN "badge" TEXT,
ADD CONSTRAINT "plans_recommended_weekly_classes_check" CHECK (
    "recommended_weekly_classes" IS NULL OR "recommended_weekly_classes" BETWEEN 1 AND 7
),
ADD CONSTRAINT "plans_badge_check" CHECK (
    "badge" IS NULL OR (char_length("badge") BETWEEN 1 AND 20 AND "badge" = btrim("badge"))
);

UPDATE "booking"."plans" SET "recommended_weekly_classes" = "weekly_class_cap"
WHERE "weekly_class_cap" IS NOT NULL;

-- «El estudio»: how to get there and whom to write to.
ALTER TABLE "booking"."branches"
ADD COLUMN "maps_url" TEXT,
ADD CONSTRAINT "branches_maps_url_check" CHECK (
    "maps_url" IS NULL OR ("maps_url" LIKE 'https://%' AND char_length("maps_url") <= 500)
);

CREATE TABLE "booking"."branch_whatsapp_numbers" (
    "id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "phone" TEXT NOT NULL,
    "label" TEXT,
    "display_order" SMALLINT NOT NULL,
    "archived_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "branch_whatsapp_numbers_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "branch_whatsapp_numbers_phone_check" CHECK ("phone" ~ '^\+[1-9][0-9]{7,14}$'),
    CONSTRAINT "branch_whatsapp_numbers_label_check" CHECK (
        "label" IS NULL OR (char_length("label") BETWEEN 1 AND 40 AND "label" = btrim("label"))
    )
);

CREATE INDEX "branch_whatsapp_numbers_branch_id_idx" ON "booking"."branch_whatsapp_numbers"("branch_id");

ALTER TABLE "booking"."branch_whatsapp_numbers" ADD CONSTRAINT "branch_whatsapp_numbers_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "booking"."branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- The welcome screen (board M0) shows once per Client. Existing Clients see it
-- once too (owner, 2026-12-05), so nothing is backfilled.
ALTER TABLE "booking"."clients" ADD COLUMN "welcome_seen_at" TIMESTAMPTZ(3);
