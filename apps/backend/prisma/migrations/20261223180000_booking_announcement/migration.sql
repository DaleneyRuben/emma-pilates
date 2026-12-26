-- booking ADR-0022 (owner 2026-12-23): when an Administrator told the Clients
-- they can book, and who. Add-only; copied to every later version.
ALTER TABLE "booking"."studio_settings_versions"
    ADD COLUMN "booking_announced_at" TIMESTAMPTZ(3),
    ADD COLUMN "booking_announced_by_account_id" UUID;

ALTER TABLE "booking"."studio_settings_versions" ADD CONSTRAINT "studio_settings_versions_booking_announced_check" CHECK (
    ("booking_announced_at" IS NULL) = ("booking_announced_by_account_id" IS NULL)
);

CREATE INDEX "studio_settings_versions_booking_announced_by_account_id_idx" ON "booking"."studio_settings_versions"("booking_announced_by_account_id");

ALTER TABLE "booking"."studio_settings_versions" ADD CONSTRAINT "studio_settings_versions_booking_announced_by_account_id_fkey" FOREIGN KEY ("booking_announced_by_account_id") REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
