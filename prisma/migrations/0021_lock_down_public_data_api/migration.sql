-- Application data is accessed through authenticated Next.js APIs and Prisma.
-- With no client policies, Supabase Data API roles are denied direct table access.
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "VendorBusinessProfile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "VendorCustomer" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Group" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GroupMember" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Contribution" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Payout" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Product" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ProductPackage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ProductPackageItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Installment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "VendorPolicyTemplate" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Payment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CustomerWallet" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CustomerWalletTransaction" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PaymentIssue" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WalletWithdrawal" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AuditLog" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
  "User",
  "VendorBusinessProfile",
  "VendorCustomer",
  "Group",
  "GroupMember",
  "Contribution",
  "Payout",
  "Product",
  "ProductPackage",
  "ProductPackageItem",
  "Installment",
  "VendorPolicyTemplate",
  "Payment",
  "CustomerWallet",
  "CustomerWalletTransaction",
  "PaymentIssue",
  "WalletWithdrawal",
  "AuditLog"
FROM anon, authenticated;
