-- Staff usability batch, migration 2 of 7 (owner approved 2026-12-09): the
-- Assistant taps «Llegó» for a booked Client at the front desk. At most one
-- live arrival per Booking; «Deshacer» sets deleted_at (ADR-0086) and a new
-- tap records a new row, so who marked what stays on record.
CREATE TABLE "booking"."booking_arrivals" (
    "id" UUID NOT NULL,
    "booking_id" UUID NOT NULL,
    "recorded_by_account_id" UUID NOT NULL,
    "recorded_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),
    "deleted_by_account_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "booking_arrivals_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "booking_arrivals_deletion_complete" CHECK (
        ("deleted_at" IS NULL) = ("deleted_by_account_id" IS NULL)
    )
);

CREATE UNIQUE INDEX "booking_arrivals_one_live_per_booking"
    ON "booking"."booking_arrivals"("booking_id") WHERE "deleted_at" IS NULL;
CREATE INDEX "booking_arrivals_booking_id_idx" ON "booking"."booking_arrivals"("booking_id");
CREATE INDEX "booking_arrivals_recorded_by_account_id_idx" ON "booking"."booking_arrivals"("recorded_by_account_id");
CREATE INDEX "booking_arrivals_deleted_by_account_id_idx" ON "booking"."booking_arrivals"("deleted_by_account_id");

ALTER TABLE "booking"."booking_arrivals" ADD CONSTRAINT "booking_arrivals_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "booking"."bookings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "booking"."booking_arrivals" ADD CONSTRAINT "booking_arrivals_recorded_by_account_id_fkey" FOREIGN KEY ("recorded_by_account_id") REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "booking"."booking_arrivals" ADD CONSTRAINT "booking_arrivals_deleted_by_account_id_fkey" FOREIGN KEY ("deleted_by_account_id") REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
