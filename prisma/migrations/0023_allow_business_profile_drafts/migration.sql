ALTER TABLE "VendorBusinessProfile"
  ALTER COLUMN "registeredName" SET DEFAULT '',
  ALTER COLUMN "entityType" DROP NOT NULL,
  ALTER COLUMN "description" SET DEFAULT '',
  ALTER COLUMN "phoneLine" SET DEFAULT '';
