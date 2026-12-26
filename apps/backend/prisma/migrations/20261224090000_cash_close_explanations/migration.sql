CREATE TABLE "back_office"."cash_close_explanations" (
    "id" UUID NOT NULL,
    "cash_close_id" UUID NOT NULL,
    "revision" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "detail" TEXT,
    "explained_by_account_id" UUID NOT NULL,
    "explained_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cash_close_explanations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "cash_close_explanations_cash_close_id_revision_key" ON "back_office"."cash_close_explanations"("cash_close_id", "revision");

CREATE INDEX "cash_close_explanations_explained_by_account_id_idx" ON "back_office"."cash_close_explanations"("explained_by_account_id");

ALTER TABLE "back_office"."cash_close_explanations" ADD CONSTRAINT "cash_close_explanations_cash_close_id_fkey" FOREIGN KEY ("cash_close_id") REFERENCES "back_office"."cash_closes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "back_office"."cash_close_explanations" ADD CONSTRAINT "cash_close_explanations_explained_by_account_id_fkey" FOREIGN KEY ("explained_by_account_id") REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "back_office"."cash_close_explanations"
  ADD CONSTRAINT "cash_close_explanations_values_check" CHECK (
    "revision" >= 1
    AND "reason" ~ '^[a-z][a-z_]{0,39}$'
    AND ("reason" = 'other') = ("detail" IS NOT NULL)
    AND ("detail" IS NULL OR (length(btrim("detail")) > 0 AND char_length("detail") <= 500))
  );

CREATE TRIGGER "cash_close_explanations_immutable"
    BEFORE UPDATE OR DELETE ON "back_office"."cash_close_explanations"
    FOR EACH ROW EXECUTE FUNCTION "back_office"."reject_movement_change"();
