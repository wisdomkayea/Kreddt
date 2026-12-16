CREATE TABLE "VendorCustomer" (
  "vendorId" TEXT NOT NULL,
  "customerId" TEXT NOT NULL,
  "displayName" TEXT NOT NULL,
  "phone" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "VendorCustomer_pkey" PRIMARY KEY ("vendorId", "customerId"),
  CONSTRAINT "VendorCustomer_vendorId_fkey"
    FOREIGN KEY ("vendorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "VendorCustomer_customerId_fkey"
    FOREIGN KEY ("customerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "VendorCustomer_vendorId_createdAt_idx"
  ON "VendorCustomer"("vendorId", "createdAt");
CREATE INDEX "VendorCustomer_customerId_idx"
  ON "VendorCustomer"("customerId");

INSERT INTO "VendorCustomer" ("vendorId", "customerId", "displayName", "phone", "createdAt")
SELECT DISTINCT
  product."vendorId",
  installment."customerId",
  customer."name",
  customer."phone",
  installment."createdAt"
FROM "Installment" installment
JOIN "Product" product ON product."id" = installment."productId"
JOIN "User" vendor ON vendor."id" = product."vendorId" AND vendor."role" = 'VENDOR'
JOIN "User" customer ON customer."id" = installment."customerId" AND customer."role" = 'CUSTOMER'
ON CONFLICT ("vendorId", "customerId") DO NOTHING;

INSERT INTO "VendorCustomer" ("vendorId", "customerId", "displayName", "phone", "createdAt")
SELECT DISTINCT
  audit."actorId",
  audit."entityId",
  customer."name",
  customer."phone",
  audit."createdAt"
FROM "AuditLog" audit
JOIN "User" vendor ON vendor."id" = audit."actorId" AND vendor."role" = 'VENDOR'
JOIN "User" customer ON customer."id" = audit."entityId" AND customer."role" = 'CUSTOMER'
WHERE audit."action" = 'CUSTOMER_CREATED'
  AND audit."entityType" = 'User'
ON CONFLICT ("vendorId", "customerId") DO NOTHING;
