-- Follow-up 294 §3 (owner's approval, 2026-11-28): the Invoice Data a Client
-- saves once and «Pedir factura en cada pago». Expand only: nullable or
-- defaulted columns, no backfill; clearing the data nulls them.
ALTER TABLE "booking"."clients"
  ADD COLUMN "invoice_tax_id" TEXT,
  ADD COLUMN "invoice_name" TEXT,
  ADD COLUMN "invoice_every_payment" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "invoice_data_updated_at" TIMESTAMPTZ(3);

-- Both or neither, as on a Payment.
ALTER TABLE "booking"."clients"
  ADD CONSTRAINT "clients_invoice_data_pair"
  CHECK (("invoice_tax_id" IS NULL) = ("invoice_name" IS NULL));
