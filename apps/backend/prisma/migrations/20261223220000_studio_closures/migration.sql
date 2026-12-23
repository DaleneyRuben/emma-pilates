-- «Cerrar días» (web idea 8, owner 2026-12-23): the days a Branch closes, and
-- how many days each Plan or unconfirmed sale moved with them. Add-only.
CREATE TABLE "booking"."studio_closures" (
    "id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "starts_on" DATE NOT NULL,
    "ends_on" DATE NOT NULL,
    "reason" TEXT NOT NULL,
    "custom_reason" TEXT,
    "adds_days" BOOLEAN NOT NULL,
    "request_key" TEXT NOT NULL,
    "closed_by_account_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "studio_closures_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "studio_closures_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "booking"."branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "studio_closures_closed_by_account_id_fkey" FOREIGN KEY ("closed_by_account_id") REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "studio_closures_dates_check" CHECK ("ends_on" >= "starts_on"),
    CONSTRAINT "studio_closures_reason_check" CHECK (
        "reason" IN ('blockades', 'holiday', 'repairs', 'other')
    ),
    CONSTRAINT "studio_closures_custom_reason_check" CHECK (
        ("reason" = 'other') = ("custom_reason" IS NOT NULL)
        AND ("custom_reason" IS NULL OR (
            char_length("custom_reason") BETWEEN 1 AND 40
            AND "custom_reason" = btrim("custom_reason")
        ))
    )
);

CREATE TABLE "booking"."studio_closure_moves" (
    "id" UUID NOT NULL,
    "studio_closure_id" UUID NOT NULL,
    "subscription_id" UUID,
    "payment_id" UUID,
    "purchase_intent_id" UUID,
    "days" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "studio_closure_moves_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "studio_closure_moves_studio_closure_id_fkey" FOREIGN KEY ("studio_closure_id") REFERENCES "booking"."studio_closures"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "studio_closure_moves_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "booking"."subscriptions"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "studio_closure_moves_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "booking"."payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "studio_closure_moves_purchase_intent_id_fkey" FOREIGN KEY ("purchase_intent_id") REFERENCES "booking"."purchase_intents"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "studio_closure_moves_days_check" CHECK ("days" > 0),
    CONSTRAINT "studio_closure_moves_one_target_check" CHECK (
        num_nonnulls("subscription_id", "payment_id", "purchase_intent_id") = 1
    )
);

CREATE UNIQUE INDEX "studio_closures_request_key_key" ON "booking"."studio_closures"("request_key");
CREATE INDEX "studio_closures_branch_id_starts_on_idx" ON "booking"."studio_closures"("branch_id", "starts_on");
CREATE INDEX "studio_closures_closed_by_account_id_idx" ON "booking"."studio_closures"("closed_by_account_id");
CREATE UNIQUE INDEX "studio_closure_moves_studio_closure_id_subscription_id_key" ON "booking"."studio_closure_moves"("studio_closure_id", "subscription_id");
CREATE UNIQUE INDEX "studio_closure_moves_studio_closure_id_payment_id_key" ON "booking"."studio_closure_moves"("studio_closure_id", "payment_id");
CREATE UNIQUE INDEX "studio_closure_moves_studio_closure_id_purchase_intent_id_key" ON "booking"."studio_closure_moves"("studio_closure_id", "purchase_intent_id");
CREATE INDEX "studio_closure_moves_subscription_id_idx" ON "booking"."studio_closure_moves"("subscription_id");
CREATE INDEX "studio_closure_moves_payment_id_idx" ON "booking"."studio_closure_moves"("payment_id");
CREATE INDEX "studio_closure_moves_purchase_intent_id_idx" ON "booking"."studio_closure_moves"("purchase_intent_id");
