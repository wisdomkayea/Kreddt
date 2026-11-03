CREATE TYPE "DeliveryReleaseType" AS ENUM (
  'AFTER_ALL_INSTALLMENTS',
  'AFTER_INSTALLMENT_COUNT',
  'AFTER_PERCENTAGE',
  'AFTER_MONTHS'
);

CREATE TYPE "DeliveryMethod" AS ENUM ('PICKUP', 'DELIVERY');

ALTER TABLE "Installment"
  ADD COLUMN "downPaymentAmount" DECIMAL(14, 2) NOT NULL DEFAULT 0,
  ADD COLUMN "deliveryReleaseType" "DeliveryReleaseType" NOT NULL DEFAULT 'AFTER_ALL_INSTALLMENTS',
  ADD COLUMN "deliveryReleaseInstallment" INTEGER,
  ADD COLUMN "deliveryReleasePercentage" DECIMAL(5, 2),
  ADD COLUMN "deliveryReleaseMonths" INTEGER,
  ADD COLUMN "deliveryMethod" "DeliveryMethod",
  ADD COLUMN "pickupLocation" TEXT,
  ADD COLUMN "deliveryAddress" TEXT,
  ADD COLUMN "expectedDeliveryDate" TIMESTAMP(3),
  ADD COLUMN "deliveryFee" DECIMAL(14, 2) NOT NULL DEFAULT 0,
  ADD COLUMN "deliveryInstructions" TEXT,
  ADD COLUMN "recipientIsProxy" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "recipientName" TEXT,
  ADD COLUMN "recipientPhone" TEXT;
