-- Booking ADR-0017 (owner 2026-12-22, «sí, autorizo agregar las tablas»): the
-- health pause. Additive only: five tables. No existing table, column, type,
-- index or trigger changes, and nothing is backfilled, so the code already
-- running works the same with this migration applied.

CREATE TABLE "booking"."health_pauses" (
    "id" UUID NOT NULL,
    "client_id" UUID NOT NULL,
    "subscription_id" UUID NOT NULL,
    "starts_on" DATE NOT NULL,
    "ends_on" DATE NOT NULL,
    "note" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "request_key" TEXT NOT NULL,
    "granted_by_account_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "health_pauses_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "booking"."health_pause_changes" (
    "id" UUID NOT NULL,
    "health_pause_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "starts_on_before" DATE,
    "ends_on_before" DATE,
    "starts_on_after" DATE,
    "ends_on_after" DATE,
    "plan_ends_on_before" DATE NOT NULL,
    "plan_ends_on_after" DATE NOT NULL,
    "changed_by_account_id" UUID NOT NULL,
    "changed_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "health_pause_changes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "booking"."health_pause_returned_classes" (
    "id" UUID NOT NULL,
    "health_pause_id" UUID NOT NULL,
    "booking_id" UUID NOT NULL,
    "cause" TEXT NOT NULL,
    "returned_at" TIMESTAMPTZ(3) NOT NULL,
    "counted_again_at" TIMESTAMPTZ(3),

    CONSTRAINT "health_pause_returned_classes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "booking"."health_pause_freeze_effects" (
    "id" UUID NOT NULL,
    "health_pause_id" UUID NOT NULL,
    "freeze_id" UUID NOT NULL,
    "effect" TEXT NOT NULL,
    "state_before" "booking"."FreezeState" NOT NULL,
    "ends_on_before" DATE NOT NULL,
    "decided_by_account_id_before" UUID,
    "decided_at_before" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "restored_at" TIMESTAMPTZ(3),

    CONSTRAINT "health_pause_freeze_effects_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "booking"."health_pause_sale_moves" (
    "id" UUID NOT NULL,
    "health_pause_id" UUID NOT NULL,
    "payment_id" UUID,
    "purchase_intent_id" UUID,
    "days" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "health_pause_sale_moves_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "health_pauses_request_key_key" ON "booking"."health_pauses"("request_key");

CREATE INDEX "health_pauses_client_id_starts_on_idx" ON "booking"."health_pauses"("client_id", "starts_on");

CREATE INDEX "health_pauses_subscription_id_idx" ON "booking"."health_pauses"("subscription_id");

CREATE INDEX "health_pauses_granted_by_account_id_idx" ON "booking"."health_pauses"("granted_by_account_id");

CREATE INDEX "health_pause_changes_health_pause_id_changed_at_idx" ON "booking"."health_pause_changes"("health_pause_id", "changed_at");

CREATE INDEX "health_pause_changes_changed_by_account_id_idx" ON "booking"."health_pause_changes"("changed_by_account_id");

CREATE INDEX "health_pause_returned_classes_health_pause_id_idx" ON "booking"."health_pause_returned_classes"("health_pause_id");

CREATE INDEX "health_pause_returned_classes_booking_id_idx" ON "booking"."health_pause_returned_classes"("booking_id");

CREATE INDEX "health_pause_freeze_effects_health_pause_id_idx" ON "booking"."health_pause_freeze_effects"("health_pause_id");

CREATE INDEX "health_pause_freeze_effects_freeze_id_idx" ON "booking"."health_pause_freeze_effects"("freeze_id");

CREATE INDEX "health_pause_freeze_effects_decided_by_account_id_before_idx" ON "booking"."health_pause_freeze_effects"("decided_by_account_id_before");

CREATE INDEX "health_pause_sale_moves_payment_id_idx" ON "booking"."health_pause_sale_moves"("payment_id");

CREATE INDEX "health_pause_sale_moves_purchase_intent_id_idx" ON "booking"."health_pause_sale_moves"("purchase_intent_id");

CREATE UNIQUE INDEX "health_pause_sale_moves_health_pause_id_payment_id_key" ON "booking"."health_pause_sale_moves"("health_pause_id", "payment_id");

CREATE UNIQUE INDEX "health_pause_sale_moves_health_pause_id_purchase_intent_id_key" ON "booking"."health_pause_sale_moves"("health_pause_id", "purchase_intent_id");

ALTER TABLE "booking"."health_pauses" ADD CONSTRAINT "health_pauses_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "booking"."clients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "booking"."health_pauses" ADD CONSTRAINT "health_pauses_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "booking"."subscriptions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "booking"."health_pauses" ADD CONSTRAINT "health_pauses_granted_by_account_id_fkey" FOREIGN KEY ("granted_by_account_id") REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "booking"."health_pause_changes" ADD CONSTRAINT "health_pause_changes_health_pause_id_fkey" FOREIGN KEY ("health_pause_id") REFERENCES "booking"."health_pauses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "booking"."health_pause_changes" ADD CONSTRAINT "health_pause_changes_changed_by_account_id_fkey" FOREIGN KEY ("changed_by_account_id") REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "booking"."health_pause_returned_classes" ADD CONSTRAINT "health_pause_returned_classes_health_pause_id_fkey" FOREIGN KEY ("health_pause_id") REFERENCES "booking"."health_pauses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "booking"."health_pause_returned_classes" ADD CONSTRAINT "health_pause_returned_classes_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "booking"."bookings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "booking"."health_pause_freeze_effects" ADD CONSTRAINT "health_pause_freeze_effects_health_pause_id_fkey" FOREIGN KEY ("health_pause_id") REFERENCES "booking"."health_pauses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "booking"."health_pause_freeze_effects" ADD CONSTRAINT "health_pause_freeze_effects_freeze_id_fkey" FOREIGN KEY ("freeze_id") REFERENCES "booking"."freezes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "booking"."health_pause_freeze_effects" ADD CONSTRAINT "health_pause_freeze_effects_decided_by_account_id_before_fkey" FOREIGN KEY ("decided_by_account_id_before") REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "booking"."health_pause_sale_moves" ADD CONSTRAINT "health_pause_sale_moves_health_pause_id_fkey" FOREIGN KEY ("health_pause_id") REFERENCES "booking"."health_pauses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "booking"."health_pause_sale_moves" ADD CONSTRAINT "health_pause_sale_moves_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "booking"."payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "booking"."health_pause_sale_moves" ADD CONSTRAINT "health_pause_sale_moves_purchase_intent_id_fkey" FOREIGN KEY ("purchase_intent_id") REFERENCES "booking"."purchase_intents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


ALTER TABLE "booking"."health_pauses"
  ADD CONSTRAINT "health_pauses_dates_check" CHECK ("ends_on" >= "starts_on"),
  ADD CONSTRAINT "health_pauses_version_check" CHECK ("version" >= 1),
  ADD CONSTRAINT "health_pauses_note_check" CHECK (
      "note" IS NULL
      OR (char_length("note") BETWEEN 1 AND 300 AND "note" = btrim("note"))
  );

-- One Client's live pauses never cross, whoever grants them and however many
-- people do it at once. Prisma cannot model an EXCLUDE; it lives only here.
ALTER TABLE "booking"."health_pauses"
  ADD CONSTRAINT "health_pauses_client_no_overlap" EXCLUDE USING gist (
      "client_id" WITH =,
      daterange("starts_on", "ends_on", '[]') WITH &&
  ) WHERE ("deleted_at" IS NULL);

-- The first change has no dates before it, and a removed pause none after.
ALTER TABLE "booking"."health_pause_changes"
  ADD CONSTRAINT "health_pause_changes_dates_check" CHECK (
      (("starts_on_before" IS NULL) = ("kind" = 'granted'))
      AND (("ends_on_before" IS NULL) = ("kind" = 'granted'))
      AND (("starts_on_after" IS NULL) = ("kind" = 'removed'))
      AND (("ends_on_after" IS NULL) = ("kind" = 'removed'))
  ),
  ADD CONSTRAINT "health_pause_changes_kind_check" CHECK (
      "kind" IN ('granted', 'changed', 'ended', 'removed')
  );

ALTER TABLE "booking"."health_pause_returned_classes"
  ADD CONSTRAINT "health_pause_returned_classes_cause_check" CHECK (
      "cause" IN ('cancelled', 'missed', 'late_cancellation')
  );

-- No class is returned twice.
CREATE UNIQUE INDEX "health_pause_returned_classes_one_live_per_booking"
  ON "booking"."health_pause_returned_classes"("booking_id")
  WHERE "counted_again_at" IS NULL;

ALTER TABLE "booking"."health_pause_freeze_effects"
  ADD CONSTRAINT "health_pause_freeze_effects_effect_check" CHECK (
      "effect" IN ('withdrawn', 'shortened')
  );

CREATE UNIQUE INDEX "health_pause_freeze_effects_one_live_per_freeze"
  ON "booking"."health_pause_freeze_effects"("health_pause_id", "freeze_id")
  WHERE "restored_at" IS NULL;

ALTER TABLE "booking"."health_pause_sale_moves"
  ADD CONSTRAINT "health_pause_sale_moves_one_sale_check" CHECK (
      num_nonnulls("payment_id", "purchase_intent_id") = 1
  ),
  ADD CONSTRAINT "health_pause_sale_moves_days_check" CHECK ("days" >= 0);
