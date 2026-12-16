-- AFT-039: the hidden «Sede Revisión» Branch Apple's and Google's reviewers
-- work in. Expand-only: every existing Branch stays a real one.
ALTER TABLE "booking"."branches"
    ADD COLUMN "store_review" BOOLEAN NOT NULL DEFAULT false;

-- At most one review Branch, so a concurrent rerun of store-review-accounts
-- can never make a second one.
CREATE UNIQUE INDEX "branches_one_store_review_key"
    ON "booking"."branches"("store_review")
    WHERE "store_review";
