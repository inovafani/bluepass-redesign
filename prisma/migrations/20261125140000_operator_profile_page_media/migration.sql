-- AlterTable
ALTER TABLE "OperatorProfile" ADD COLUMN "coverUrl" TEXT,
ADD COLUMN "galleryUrls" TEXT[] DEFAULT ARRAY[]::TEXT[];
