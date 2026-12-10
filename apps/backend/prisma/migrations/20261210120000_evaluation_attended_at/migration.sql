-- BG-5 (owner approved 2026-12-10, OQ-10 b): the Nutritionist's «Asistió» is
-- stored apart from «Faltó» (the no_show state). Null while unmarked or after
-- «Faltó»; she can mark from the start time on, with no time limit, and
-- switch or clear the mark. Existing rows stay unmarked.
ALTER TABLE "booking"."evaluations" ADD COLUMN "attended_at" TIMESTAMPTZ(3);

ALTER TABLE "booking"."evaluations" ADD CONSTRAINT "evaluations_attended_only_when_booked"
    CHECK ("attended_at" IS NULL OR "state" = 'booked');
