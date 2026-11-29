-- Owner's approval, 2026-11-28 («SI», to «¿Apruebas el diseño de pagos y su
-- migración?»): the Administrator sets, from a month on, the monthly salary
-- of an Assistant, the base of a Coordinator, and the pay per Evaluation of a
-- Nutritionist. A dated history like pay_rate_rules; a row is never deleted.
CREATE TYPE "back_office"."StaffSalaryKind" AS ENUM ('monthly', 'per_evaluation');

CREATE TABLE "back_office"."staff_salaries" (
    "id" UUID NOT NULL,
    "staff_member_id" UUID NOT NULL,
    "kind" "back_office"."StaffSalaryKind" NOT NULL,
    "amount_centavos" INTEGER NOT NULL,
    "effective_from" DATE NOT NULL,
    -- Null only for the rows this migration seeds.
    "created_by_account_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "staff_salaries_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "staff_salaries_amount_positive" CHECK ("amount_centavos" > 0),
    CONSTRAINT "staff_salaries_effective_from_first_day"
      CHECK (EXTRACT(DAY FROM "effective_from") = 1)
);

ALTER TABLE "back_office"."staff_salaries"
  ADD CONSTRAINT "staff_salaries_staff_member_id_fkey"
  FOREIGN KEY ("staff_member_id")
  REFERENCES "booking"."staff_members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "back_office"."staff_salaries"
  ADD CONSTRAINT "staff_salaries_created_by_account_id_fkey"
  FOREIGN KEY ("created_by_account_id")
  REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- One live amount per person, kind and month; a correction removes the row
-- it replaces.
CREATE UNIQUE INDEX "staff_salaries_member_kind_from_key"
  ON "back_office"."staff_salaries"("staff_member_id", "kind", "effective_from")
  WHERE "deleted_at" IS NULL;

CREATE INDEX "staff_salaries_created_by_account_id_idx"
  ON "back_office"."staff_salaries"("created_by_account_id");

-- The Coordinator's base was Bs 3.500 in code since she joined; it keeps
-- paying her months from then.
INSERT INTO "back_office"."staff_salaries"
  ("id", "staff_member_id", "kind", "amount_centavos", "effective_from")
SELECT gen_random_uuid(), "id", 'monthly', 350000,
       date_trunc('month', "created_at" AT TIME ZONE 'America/La_Paz')::date
  FROM "booking"."staff_members"
 WHERE "role" = 'coordinator' AND "deleted_at" IS NULL;

-- A Nutritionist was paid by hand until now: Bs 50 per Evaluation from the
-- month this runs, so no month she may already have been paid comes back
-- as owed.
INSERT INTO "back_office"."staff_salaries"
  ("id", "staff_member_id", "kind", "amount_centavos", "effective_from")
SELECT gen_random_uuid(), "id", 'per_evaluation', 5000,
       date_trunc('month', now() AT TIME ZONE 'America/La_Paz')::date
  FROM "booking"."staff_members"
 WHERE "role" = 'nutritionist' AND "deleted_at" IS NULL;
