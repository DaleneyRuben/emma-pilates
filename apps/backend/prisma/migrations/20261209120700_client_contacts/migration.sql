-- Staff usability batch, migration 6 of 7, part 2 (owner approved 2026-12-09):
-- a contact logged by hand («Anotar»), from a Contact Alert or from the Client
-- file, with what happened and an optional note. «Deshacer» sets deleted_at
-- (ADR-0086). contact_alerts.contacted_at is still set, so released builds
-- read the alert as contacted.
CREATE TABLE "booking"."client_contacts" (
    "id" UUID NOT NULL,
    "client_id" UUID NOT NULL,
    "contact_alert_id" UUID,
    "outcome" TEXT NOT NULL,
    "note" TEXT,
    "contacted_by_account_id" UUID NOT NULL,
    "contacted_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "client_contacts_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "client_contacts_outcome_check" CHECK (
        "outcome" IN ('responded', 'no_answer', 'will_renew', 'not_interested', 'will_book')
    ),
    CONSTRAINT "client_contacts_note_check" CHECK (
        "note" IS NULL OR (char_length(btrim("note")) BETWEEN 1 AND 500 AND "note" = btrim("note"))
    )
);

CREATE INDEX "client_contacts_client_id_contacted_at_idx" ON "booking"."client_contacts"("client_id", "contacted_at");
CREATE INDEX "client_contacts_contact_alert_id_idx" ON "booking"."client_contacts"("contact_alert_id");
CREATE INDEX "client_contacts_contacted_by_account_id_idx" ON "booking"."client_contacts"("contacted_by_account_id");

ALTER TABLE "booking"."client_contacts" ADD CONSTRAINT "client_contacts_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "booking"."clients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "booking"."client_contacts" ADD CONSTRAINT "client_contacts_contact_alert_id_fkey" FOREIGN KEY ("contact_alert_id") REFERENCES "booking"."contact_alerts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "booking"."client_contacts" ADD CONSTRAINT "client_contacts_contacted_by_account_id_fkey" FOREIGN KEY ("contacted_by_account_id") REFERENCES "system"."accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
