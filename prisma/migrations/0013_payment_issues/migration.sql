CREATE TYPE "PaymentIssueReason" AS ENUM (
  'AMOUNT_INCORRECT',
  'NOT_MY_PAYMENT',
  'DUPLICATE_PAYMENT',
  'WRONG_PURCHASE',
  'DATE_OR_METHOD_INCORRECT',
  'OTHER'
);

CREATE TYPE "PaymentIssueStatus" AS ENUM (
  'SUBMITTED',
  'UNDER_REVIEW',
  'RESOLVED',
  'DECLINED'
);

CREATE TABLE "PaymentIssue" (
  "id" TEXT NOT NULL,
  "paymentId" TEXT NOT NULL,
  "customerId" TEXT NOT NULL,
  "reason" "PaymentIssueReason" NOT NULL,
  "details" TEXT,
  "attachmentDataUrl" TEXT,
  "status" "PaymentIssueStatus" NOT NULL DEFAULT 'SUBMITTED',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "PaymentIssue_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PaymentIssue_paymentId_fkey"
    FOREIGN KEY ("paymentId") REFERENCES "Payment"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "PaymentIssue_customerId_fkey"
    FOREIGN KEY ("customerId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "PaymentIssue_paymentId_status_idx"
  ON "PaymentIssue"("paymentId", "status");

CREATE INDEX "PaymentIssue_customerId_createdAt_idx"
  ON "PaymentIssue"("customerId", "createdAt");
