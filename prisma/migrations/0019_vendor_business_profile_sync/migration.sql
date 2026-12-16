ALTER TABLE "VendorBusinessProfile"
  ADD COLUMN "businessName" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "tinNumber" TEXT,
  ADD COLUMN "social" TEXT,
  ADD COLUMN "website" TEXT;

UPDATE "VendorBusinessProfile"
SET "businessName" = "registeredName"
WHERE "businessName" = '';
