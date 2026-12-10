-- Staff usability batch, migration 4 of 7, part 2 (owner approved 2026-12-09,
-- «apruebo la migración con inicio desde hoy»): from 2026-12-09 Attendance
-- changes a Trainer's pay. A Session nobody attended pays this share of its
-- rate, one without saved Attendance pays Bs 0 until it is saved, and one
-- cancelled for not reaching the Minimum Bookings pays Bs 0. NULL on the
-- earlier rows keeps their rules: Attendance does not change pay, and the
-- cancelled Session pays Bs 25.
ALTER TABLE "back_office"."pay_rate_rules"
    ADD COLUMN "nobody_attended_percent" SMALLINT,
    ADD CONSTRAINT "pay_rate_rules_nobody_attended_percent_check"
        CHECK ("nobody_attended_percent" BETWEEN 0 AND 100);

INSERT INTO "back_office"."pay_rate_rules" (
    "id",
    "class_centavos",
    "included_students",
    "extra_student_centavos",
    "minimum_not_met_centavos",
    "commission_percent",
    "nobody_attended_percent",
    "effective_from"
)
SELECT
    '01910000-0006-7000-8000-000000000002',
    "class_centavos",
    "included_students",
    "extra_student_centavos",
    0,
    "commission_percent",
    50,
    DATE '2026-12-09'
FROM "back_office"."pay_rate_rules"
WHERE "effective_from" <= DATE '2026-12-09'
ORDER BY "effective_from" DESC
LIMIT 1;
