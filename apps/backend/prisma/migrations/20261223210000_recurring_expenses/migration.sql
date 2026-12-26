-- «Se repite cada mes» (owner 2026-12-23): a repeated Expense and the Expenses
-- that pay it, each for one month. Add-only: no Expense already recorded changes.
CREATE TABLE "back_office"."recurring_expenses" (
    "id" UUID NOT NULL,
    "created_by_account_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    -- The first month it is no longer expected; null while it repeats.
    "ended_from" DATE,
    "ended_by_account_id" UUID,
    "ended_at" TIMESTAMPTZ(3),

    CONSTRAINT "recurring_expenses_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "recurring_expenses_ended_from_first_day"
      CHECK (EXTRACT(DAY FROM "ended_from") = 1),
    CONSTRAINT "recurring_expenses_end_complete" CHECK (
      ("ended_from" IS NULL) = ("ended_at" IS NULL)
      AND ("ended_from" IS NULL) = ("ended_by_account_id" IS NULL))
);

ALTER TABLE "back_office"."recurring_expenses"
  ADD CONSTRAINT "recurring_expenses_created_by_account_id_fkey"
  FOREIGN KEY ("created_by_account_id")
  REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "back_office"."recurring_expenses"
  ADD CONSTRAINT "recurring_expenses_ended_by_account_id_fkey"
  FOREIGN KEY ("ended_by_account_id")
  REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "recurring_expenses_created_by_account_id_idx"
  ON "back_office"."recurring_expenses"("created_by_account_id");
CREATE INDEX "recurring_expenses_ended_by_account_id_idx"
  ON "back_office"."recurring_expenses"("ended_by_account_id");

CREATE TRIGGER "recurring_expenses_reject_delete"
    BEFORE DELETE ON "back_office"."recurring_expenses"
    FOR EACH ROW EXECUTE FUNCTION "back_office"."reject_history_delete"();

-- Which repeated expense it pays, and which month of it: the rent of January
-- can be paid on 30 December or on 2 February.
ALTER TABLE "back_office"."expenses"
  ADD COLUMN "recurring_expense_id" UUID,
  ADD COLUMN "recurring_month" DATE;

ALTER TABLE "back_office"."expenses"
  ADD CONSTRAINT "expenses_recurring_complete" CHECK (
    ("recurring_expense_id" IS NULL) = ("recurring_month" IS NULL)),
  ADD CONSTRAINT "expenses_recurring_month_first_day"
    CHECK (EXTRACT(DAY FROM "recurring_month") = 1),
  ADD CONSTRAINT "expenses_recurring_expense_id_fkey"
    FOREIGN KEY ("recurring_expense_id")
    REFERENCES "back_office"."recurring_expenses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "expenses_recurring_expense_id_recurring_month_idx"
  ON "back_office"."expenses"("recurring_expense_id", "recurring_month");
