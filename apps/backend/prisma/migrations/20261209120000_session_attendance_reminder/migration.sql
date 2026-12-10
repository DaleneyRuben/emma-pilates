-- Staff usability batch, migration 1 of 7 (owner approved 2026-12-09, «Sí,
-- apruebo»): the worker pushes «Falta tomar asistencia» to the Trainer once,
-- 30 minutes after a Session ends without Attendance. Additive only.
ALTER TABLE "booking"."sessions" ADD COLUMN "attendance_reminder_sent_at" TIMESTAMPTZ(3);
