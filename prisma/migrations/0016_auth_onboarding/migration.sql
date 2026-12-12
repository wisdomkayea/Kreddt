CREATE TYPE "BusinessEntityType" AS ENUM (
  'OWNER',
  'PARTNERSHIP',
  'LIMITED_LIABILITY',
  'OTHER'
);

CREATE TYPE "BusinessVerificationStatus" AS ENUM (
  'DRAFT',
  'PENDING',
  'APPROVED',
  'REJECTED',
  'SKIPPED'
);

CREATE TABLE "VendorBusinessProfile" (
  "id" TEXT NOT NULL,
  "vendorId" TEXT NOT NULL,
  "registeredName" TEXT NOT NULL,
  "entityType" "BusinessEntityType" NOT NULL,
  "description" TEXT NOT NULL,
  "phoneLine" TEXT NOT NULL,
  "registrationNumber" TEXT,
  "documentFileName" TEXT,
  "documentMimeType" TEXT,
  "documentData" BYTEA,
  "verificationStatus" "BusinessVerificationStatus" NOT NULL DEFAULT 'DRAFT',
  "submittedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "VendorBusinessProfile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PasswordResetToken" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "usedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PasswordResetToken_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "VendorBusinessProfile_vendorId_key"
  ON "VendorBusinessProfile"("vendorId");
CREATE UNIQUE INDEX "PasswordResetToken_userId_key"
  ON "PasswordResetToken"("userId");
CREATE UNIQUE INDEX "PasswordResetToken_tokenHash_key"
  ON "PasswordResetToken"("tokenHash");

ALTER TABLE "VendorBusinessProfile"
  ADD CONSTRAINT "VendorBusinessProfile_vendorId_fkey"
  FOREIGN KEY ("vendorId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PasswordResetToken"
  ADD CONSTRAINT "PasswordResetToken_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
