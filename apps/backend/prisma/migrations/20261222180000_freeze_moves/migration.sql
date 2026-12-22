-- booking ADR-0010 (owner 2026-12-22): an approved Freeze moves the plans and
-- the unconfirmed sales that come after the frozen one. Add-only.
CREATE TABLE "booking"."freeze_moves" (
    "id" UUID NOT NULL,
    "freeze_id" UUID NOT NULL,
    "subscription_id" UUID,
    "payment_id" UUID,
    "purchase_intent_id" UUID,
    "days" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "freeze_moves_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "freeze_moves_subscription_id_idx" ON "booking"."freeze_moves"("subscription_id");

CREATE INDEX "freeze_moves_payment_id_idx" ON "booking"."freeze_moves"("payment_id");

CREATE INDEX "freeze_moves_purchase_intent_id_idx" ON "booking"."freeze_moves"("purchase_intent_id");

CREATE UNIQUE INDEX "freeze_moves_freeze_id_subscription_id_key" ON "booking"."freeze_moves"("freeze_id", "subscription_id");

CREATE UNIQUE INDEX "freeze_moves_freeze_id_payment_id_key" ON "booking"."freeze_moves"("freeze_id", "payment_id");

CREATE UNIQUE INDEX "freeze_moves_freeze_id_purchase_intent_id_key" ON "booking"."freeze_moves"("freeze_id", "purchase_intent_id");

ALTER TABLE "booking"."freeze_moves" ADD CONSTRAINT "freeze_moves_freeze_id_fkey" FOREIGN KEY ("freeze_id") REFERENCES "booking"."freezes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "booking"."freeze_moves" ADD CONSTRAINT "freeze_moves_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "booking"."subscriptions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "booking"."freeze_moves" ADD CONSTRAINT "freeze_moves_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "booking"."payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "booking"."freeze_moves" ADD CONSTRAINT "freeze_moves_purchase_intent_id_fkey" FOREIGN KEY ("purchase_intent_id") REFERENCES "booking"."purchase_intents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "booking"."freeze_moves"
  ADD CONSTRAINT "freeze_moves_one_target_check" CHECK (
      num_nonnulls("subscription_id", "payment_id", "purchase_intent_id") = 1
  );
