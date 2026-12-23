-- When the team noted that a Client does not want promotions; null while nobody did.
ALTER TABLE "booking"."clients" ADD COLUMN "promotions_refused_at" TIMESTAMPTZ(3);
