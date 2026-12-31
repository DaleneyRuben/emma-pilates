-- V06-11 (owner, 2026-12-30): a weekly series can change or end from its first
-- class; the one replaced keeps no day at all.
ALTER TABLE "booking"."session_schedules"
  DROP CONSTRAINT "session_schedules_values_check",
  ADD CONSTRAINT "session_schedules_values_check" CHECK (
    "weekday" BETWEEN 1 AND 7
    AND "capacity" > 0
    AND ("effective_until" IS NULL
      OR "effective_until" >= "effective_from")
  );
