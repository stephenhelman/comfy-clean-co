-- AlterTable: additive, nullable, no backfill. Existing rows untouched.
ALTER TABLE "GoogleReview" ADD COLUMN     "authorPhotoUri" TEXT,
ADD COLUMN     "authorUri" TEXT,
ADD COLUMN     "reviewUri" TEXT,
ADD COLUMN     "resourceName" TEXT;

-- CreateIndex (NULLs are distinct in Postgres, so manual rows don't collide)
CREATE UNIQUE INDEX "GoogleReview_resourceName_key" ON "GoogleReview"("resourceName");
