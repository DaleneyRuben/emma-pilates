-- «Contactada» in «Compras sin terminar»: who on the team wrote to the Client
-- about a purchase she left unfinished, and when (booking ADR-0020).
ALTER TABLE "booking"."purchase_intents"
  ADD COLUMN "contacted_at" TIMESTAMPTZ(3),
  ADD COLUMN "contacted_by_account_id" UUID;

ALTER TABLE "booking"."purchase_intents"
  ADD CONSTRAINT "purchase_intents_contacted_by_account_id_fkey"
    FOREIGN KEY ("contacted_by_account_id") REFERENCES "system"."accounts"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "purchase_intents_contacted_check" CHECK (
    ("contacted_at" IS NULL) = ("contacted_by_account_id" IS NULL)
  );

CREATE INDEX "purchase_intents_contacted_by_account_id_idx"
  ON "booking"."purchase_intents"("contacted_by_account_id");
