-- Idea 16 (owner, 2026-12-23): the Google link behind «Dejar una reseña en
-- Google». Optional; the server also checks that the address is Google's.
ALTER TABLE "booking"."branches"
ADD COLUMN "review_url" TEXT,
ADD CONSTRAINT "branches_review_url_check" CHECK (
    "review_url" IS NULL OR ("review_url" LIKE 'https://%' AND char_length("review_url") <= 500)
);
