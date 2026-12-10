-- Staff usability batch, migration 4 of 7, part 1 (owner approved 2026-12-09):
-- the Trainer pay lines for a Session without saved Attendance (Bs 0 until
-- saved), one nobody attended (half pay), and one under attendance review.
-- On its own because a new enum value cannot be used in the transaction that
-- adds it.
ALTER TYPE "back_office"."PayStatementLineKind" ADD VALUE 'attendance_pending';
ALTER TYPE "back_office"."PayStatementLineKind" ADD VALUE 'nobody_attended';
ALTER TYPE "back_office"."PayStatementLineKind" ADD VALUE 'attendance_in_review';
