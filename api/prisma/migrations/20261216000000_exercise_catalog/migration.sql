-- Add exercise catalog fields and catalog metadata.
ALTER TABLE "Exercise" ADD COLUMN "zone" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Exercise" ADD COLUMN "muscle" TEXT NOT NULL DEFAULT '';

CREATE TABLE "CatalogMeta" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    CONSTRAINT "CatalogMeta_pkey" PRIMARY KEY ("key")
);

CREATE INDEX "Exercise_zone_idx" ON "Exercise"("zone");
