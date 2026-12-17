-- Follow-up 338b (owner approved 2026-12-17, Opción 2): a Client's request to
-- hear when the preventa starts, one per Client. notified_at is set once, in
-- the same transaction as her notice, so nobody is told twice. deleted_at only
-- for ADR-0086's soft delete; nothing deletes a request today.
CREATE TABLE "booking"."presale_interests" (
    "id" UUID NOT NULL,
    "client_id" UUID NOT NULL,
    "requested_at" TIMESTAMPTZ(3) NOT NULL,
    "notified_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "presale_interests_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "presale_interests_notified_after_request_check"
        CHECK ("notified_at" IS NULL OR "notified_at" >= "requested_at")
);

CREATE UNIQUE INDEX "presale_interests_client_id_key" ON "booking"."presale_interests"("client_id");
-- The worker's sweep (who still waits) and the admin list (newest first).
CREATE INDEX "presale_interests_notified_at_idx" ON "booking"."presale_interests"("notified_at");
CREATE INDEX "presale_interests_requested_at_idx" ON "booking"."presale_interests"("requested_at");

ALTER TABLE "booking"."presale_interests" ADD CONSTRAINT "presale_interests_client_id_fkey"
    FOREIGN KEY ("client_id") REFERENCES "booking"."clients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
