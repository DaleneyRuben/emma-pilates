-- AFT-027 (follow-ups 339, 339a and 339b): approved by the owner on
-- 2026-12-17 («Aprobado»). Each Trainer is paid daily, weekly (Monday to
-- Sunday), per quincena (1-15 / 16-end) or monthly, from a date on; the
-- Nutritionist is paid one statement per Evaluation.

CREATE TYPE "back_office"."StaffPayPeriodKind" AS ENUM ('daily', 'weekly', 'semimonthly', 'monthly');

-- A Trainer's pay period from a day on, a dated history like
-- staff_salaries; the one in force on a day is the live row with the latest
-- effective_from on or before it. Only Trainers have rows (the API holds it).
CREATE TABLE "back_office"."staff_pay_periods" (
    "id" UUID NOT NULL,
    "staff_member_id" UUID NOT NULL,
    "period" "back_office"."StaffPayPeriodKind" NOT NULL,
    "effective_from" DATE NOT NULL,
    -- Null only for the rows this migration seeds.
    "created_by_account_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "staff_pay_periods_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "back_office"."staff_pay_periods"
  ADD CONSTRAINT "staff_pay_periods_staff_member_id_fkey"
  FOREIGN KEY ("staff_member_id")
  REFERENCES "booking"."staff_members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "back_office"."staff_pay_periods"
  ADD CONSTRAINT "staff_pay_periods_created_by_account_id_fkey"
  FOREIGN KEY ("created_by_account_id")
  REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- One live period per Trainer and start day; a correction removes the row it
-- replaces.
CREATE UNIQUE INDEX "staff_pay_periods_member_from_key"
  ON "back_office"."staff_pay_periods"("staff_member_id", "effective_from")
  WHERE "deleted_at" IS NULL;

CREATE INDEX "staff_pay_periods_created_by_account_id_idx"
  ON "back_office"."staff_pay_periods"("created_by_account_id");

-- Every Trainer is paid by month today: she keeps it from the month she was
-- created, so no month changes.
INSERT INTO "back_office"."staff_pay_periods"
  ("id", "staff_member_id", "period", "effective_from")
SELECT gen_random_uuid(), "id", 'monthly',
       date_trunc('month', "created_at" AT TIME ZONE 'America/La_Paz')::date
  FROM "booking"."staff_members"
 WHERE "role" = 'trainer' AND "deleted_at" IS NULL;

-- A Nutritionist's statement for one Evaluation, payable on its own with its
-- own receipt (owner, 339a answer 6).
ALTER TABLE "back_office"."pay_statements" ADD COLUMN "evaluation_id" UUID;

ALTER TABLE "back_office"."pay_statements"
  ADD CONSTRAINT "pay_statements_evaluation_id_fkey"
  FOREIGN KEY ("evaluation_id")
  REFERENCES "booking"."evaluations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- An Evaluation's statement covers its one Bolivia day.
ALTER TABLE "back_office"."pay_statements"
  ADD CONSTRAINT "pay_statements_evaluation_one_day"
  CHECK ("evaluation_id" IS NULL OR "period_end" = "period_start" + 1);

-- Each Evaluation is paid once.
CREATE UNIQUE INDEX "pay_statements_evaluation_live_key"
  ON "back_office"."pay_statements"("evaluation_id")
  WHERE "deleted_at" IS NULL AND "evaluation_id" IS NOT NULL;

-- ADR-0109's rule, now between period statements only: two Evaluations of
-- one day are two statements.
ALTER TABLE "back_office"."pay_statements"
  DROP CONSTRAINT "pay_statements_staff_member_period_no_overlap";

ALTER TABLE "back_office"."pay_statements"
  ADD CONSTRAINT "pay_statements_staff_member_period_no_overlap" EXCLUDE USING gist (
      "staff_member_id" WITH =,
      daterange("period_start", "period_end", '[)') WITH &&
  ) WHERE ("deleted_at" IS NULL AND "evaluation_id" IS NULL);

-- An Evaluation's statement never sits inside a period statement of the same
-- person (her November paid as a month), so nothing is paid twice at the
-- change. Prisma cannot model either EXCLUDE; they live only here.
ALTER TABLE "back_office"."pay_statements"
  ADD CONSTRAINT "pay_statements_evaluation_outside_periods" EXCLUDE USING gist (
      "staff_member_id" WITH =,
      daterange("period_start", "period_end", '[)') WITH &&,
      ("evaluation_id" IS NULL) WITH <>
  ) WHERE ("deleted_at" IS NULL);

CREATE INDEX "pay_statements_evaluation_id_idx"
  ON "back_office"."pay_statements"("evaluation_id");
