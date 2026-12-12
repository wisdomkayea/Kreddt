ALTER TYPE "PaymentMethod" ADD VALUE IF NOT EXISTS 'WALLET';

CREATE TYPE "CustomerWalletTransactionType" AS ENUM (
  'DEMO_TOP_UP',
  'INSTALLMENT_PAYMENT'
);

CREATE TABLE "CustomerWallet" (
  "id" TEXT NOT NULL,
  "customerId" TEXT NOT NULL,
  "balance" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CustomerWallet_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CustomerWalletTransaction" (
  "id" TEXT NOT NULL,
  "walletId" TEXT NOT NULL,
  "paymentId" TEXT,
  "type" "CustomerWalletTransactionType" NOT NULL,
  "amount" DECIMAL(14,2) NOT NULL,
  "reference" TEXT NOT NULL,
  "memo" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CustomerWalletTransaction_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CustomerWallet_customerId_key"
  ON "CustomerWallet"("customerId");
CREATE INDEX "CustomerWalletTransaction_walletId_createdAt_idx"
  ON "CustomerWalletTransaction"("walletId", "createdAt");
CREATE UNIQUE INDEX "CustomerWalletTransaction_paymentId_key"
  ON "CustomerWalletTransaction"("paymentId");
CREATE UNIQUE INDEX "CustomerWalletTransaction_reference_key"
  ON "CustomerWalletTransaction"("reference");

ALTER TABLE "CustomerWallet"
  ADD CONSTRAINT "CustomerWallet_customerId_fkey"
  FOREIGN KEY ("customerId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CustomerWalletTransaction"
  ADD CONSTRAINT "CustomerWalletTransaction_walletId_fkey"
  FOREIGN KEY ("walletId") REFERENCES "CustomerWallet"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CustomerWalletTransaction"
  ADD CONSTRAINT "CustomerWalletTransaction_paymentId_fkey"
  FOREIGN KEY ("paymentId") REFERENCES "Payment"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
