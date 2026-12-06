-- AlterTable
ALTER TABLE "OperatorProfile" ADD COLUMN "slug" TEXT,
ADD COLUMN "about" TEXT,
ADD COLUMN "logoUrl" TEXT;

-- One-off: give every existing profile its public address. A claimed prepared page keeps the slug
-- it already has (so existing links keep working); the rest are made from the business name, and a
-- name shared by several profiles gets -2, -3 ... so the unique index below can be created.
WITH base AS (
  SELECT id,
         COALESCE(
           NULLIF("claimedOperatorSlug", ''),
           NULLIF(trim(both '-' from lower(regexp_replace(COALESCE("companyName", ''), '[^a-zA-Z0-9]+', '-', 'g'))), ''),
           'operator'
         ) AS s,
         "createdAt"
  FROM "OperatorProfile"
), ranked AS (
  SELECT id, s, row_number() OVER (PARTITION BY s ORDER BY "createdAt", id) AS n FROM base
)
UPDATE "OperatorProfile" p
SET "slug" = CASE WHEN r.n = 1 THEN r.s ELSE r.s || '-' || r.n END
FROM ranked r
WHERE p.id = r.id;

-- CreateIndex
CREATE UNIQUE INDEX "OperatorProfile_slug_key" ON "OperatorProfile"("slug");
