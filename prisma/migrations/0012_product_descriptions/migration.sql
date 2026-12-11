ALTER TABLE "Product"
  ADD COLUMN IF NOT EXISTS "description" TEXT;

ALTER TABLE "ProductPackage"
  ADD COLUMN IF NOT EXISTS "description" TEXT;
