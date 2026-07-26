-- AlterTable: additive, nullable. No data loss.
ALTER TABLE "GoogleReview" ADD COLUMN     "source" TEXT;

-- CreateIndex
CREATE INDEX "GoogleReview_source_idx" ON "GoogleReview"("source");

-- Backfill (one-time): classify existing rows by their key shape.
-- Poller rows use `${placeId}:${author}:${time}` keys; manual entries use `manual:${uuid}`.
-- Per owner: every hand-entered review to date is a real Google review copied by hand,
-- so `manual:` rows become "manual_google" (they count as Google), not "testimonial".
UPDATE "GoogleReview" SET "source" = 'poll'          WHERE "source" IS NULL AND "googleReviewId" NOT LIKE 'manual:%';
UPDATE "GoogleReview" SET "source" = 'manual_google' WHERE "source" IS NULL AND "googleReviewId" LIKE 'manual:%';
