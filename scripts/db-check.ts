import { PrismaClient } from "@prisma/client";

type Check = {
  name: string;
  passed: boolean;
  details?: string;
};

const prisma = new PrismaClient();

async function tableExists(tableName: string) {
  const rows = await prisma.$queryRaw<Array<{ exists: string | null }>>`
    SELECT to_regclass(${`public."${tableName}"`})::text AS "exists"
  `;
  return Boolean(rows[0]?.exists);
}

async function legacyGroupDataRemoved() {
  const rows = await prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*)::bigint AS "count"
    FROM "User"
    WHERE "role"::text IN ('ADMIN', 'MEMBER')
  `;
  return Number(rows[0]?.count ?? 0) === 0;
}

async function groupAuditDataRemoved() {
  const rows = await prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*)::bigint AS "count"
    FROM "AuditLog"
    WHERE "entityType" IN ('Group', 'Contribution', 'Payout')
  `;
  return Number(rows[0]?.count ?? 0) === 0;
}

async function columnExists(tableName: string, columnName: string) {
  const rows = await prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*)::bigint AS "count"
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = ${tableName}
      AND column_name = ${columnName}
  `;
  return Number(rows[0]?.count ?? 0) > 0;
}

async function columnIsAbsent(tableName: string, columnName: string) {
  const rows = await prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*)::bigint AS "count"
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = ${tableName}
      AND column_name = ${columnName}
  `;
  return Number(rows[0]?.count ?? 0) === 0;
}

async function indexExists(indexName: string) {
  const rows = await prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*)::bigint AS "count"
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname = ${indexName}
  `;
  return Number(rows[0]?.count ?? 0) > 0;
}

async function constraintExists(constraintName: string) {
  const rows = await prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*)::bigint AS "count"
    FROM pg_constraint
    WHERE conname = ${constraintName}
  `;
  return Number(rows[0]?.count ?? 0) > 0;
}

async function rowLevelSecurityEnabled(tableName: string) {
  const rows = await prisma.$queryRaw<Array<{ enabled: boolean }>>`
    SELECT table_info.relrowsecurity AS "enabled"
    FROM pg_class table_info
    JOIN pg_namespace schema_info ON schema_info.oid = table_info.relnamespace
    WHERE schema_info.nspname = 'public'
      AND table_info.relname = ${tableName}
      AND table_info.relkind = 'r'
  `;
  return rows[0]?.enabled ?? false;
}

async function migrationApplied(migrationName: string) {
  const rows = await prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*)::bigint AS "count"
    FROM "_prisma_migrations"
    WHERE "migration_name" = ${migrationName}
      AND "finished_at" IS NOT NULL
  `;
  return Number(rows[0]?.count ?? 0) > 0;
}

async function main() {
  const checks: Check[] = [];

  const requiredTables = [
    "User",
    "Product",
    "Installment",
    "Payment",
    "WalletWithdrawal",
    "CustomerWallet",
    "CustomerWalletTransaction",
    "VendorBusinessProfile",
    "VendorCustomer",
    "ProductPackage",
    "ProductPackageItem",
    "VendorPolicyTemplate",
    "AuditLog",
  ];

  for (const table of requiredTables) {
    checks.push({
      name: `table:${table}`,
      passed: await tableExists(table),
    });
  }

  const rlsProtectedTables = [
    "User",
    "VendorBusinessProfile",
    "VendorCustomer",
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
    "AuditLog",
  ];

  for (const table of rlsProtectedTables) {
    checks.push({
      name: `rls:${table}`,
      passed: await rowLevelSecurityEnabled(table),
    });
  }

  for (const table of ["Group", "GroupMember", "Contribution", "Payout"]) {
    checks.push({
      name: `table:${table}_removed`,
      passed: !(await tableExists(table)),
    });
  }

  checks.push({
    name: "data:legacy_group_roles_removed",
    passed: await legacyGroupDataRemoved(),
  });
  checks.push({
    name: "data:group_audit_entries_removed",
    passed: await groupAuditDataRemoved(),
  });

  const requiredColumns: Array<[string, string]> = [
    ["Product", "imageUrl"],
    ["Product", "kind"],
    ["Installment", "policyTemplateId"],
    ["Installment", "policyTemplateName"],
    ["Installment", "policyTemplateContent"],
    ["Installment", "policyAppliedAt"],
    ["Installment", "policyAcceptedAt"],
    ["VendorCustomer", "displayName"],
    ["VendorCustomer", "phone"],
  ];

  for (const [table, column] of requiredColumns) {
    checks.push({
      name: `column:${table}.${column}`,
      passed: await columnExists(table, column),
    });
  }

  checks.push({
    name: "column:User.supabaseUserId",
    passed: await columnExists("User", "supabaseUserId"),
  });
  checks.push({
    name: "column:User.passwordHash_removed",
    passed: await columnIsAbsent("User", "passwordHash"),
  });

  const requiredIndexes = [
    "User_supabaseUserId_key",
    "Installment_policyTemplateId_idx",
    "VendorPolicyTemplate_vendorId_idx",
    "VendorPolicyTemplate_vendorId_name_key",
    "WalletWithdrawal_vendorId_idx",
    "CustomerWallet_customerId_key",
    "CustomerWalletTransaction_walletId_createdAt_idx",
    "CustomerWalletTransaction_reference_key",
    "VendorCustomer_vendorId_createdAt_idx",
    "VendorCustomer_customerId_idx",
  ];

  for (const index of requiredIndexes) {
    checks.push({
      name: `index:${index}`,
      passed: await indexExists(index),
    });
  }

  const requiredConstraints = [
    "Installment_policyTemplateId_fkey",
    "VendorPolicyTemplate_vendorId_fkey",
    "WalletWithdrawal_vendorId_fkey",
    "CustomerWallet_customerId_fkey",
    "CustomerWalletTransaction_walletId_fkey",
    "VendorCustomer_vendorId_fkey",
    "VendorCustomer_customerId_fkey",
  ];

  for (const constraint of requiredConstraints) {
    checks.push({
      name: `constraint:${constraint}`,
      passed: await constraintExists(constraint),
    });
  }

  checks.push({
    name: "migration:0006_policy_templates",
    passed: await migrationApplied("0006_policy_templates"),
  });
  checks.push({
    name: "migration:0007_policy_schema_repair",
    passed: await migrationApplied("0007_policy_schema_repair"),
  });
  checks.push({
    name: "migration:0015_customer_wallet",
    passed: await migrationApplied("0015_customer_wallet"),
  });
  checks.push({
    name: "migration:0016_auth_onboarding",
    passed: await migrationApplied("0016_auth_onboarding"),
  });
  checks.push({
    name: "migration:0017_supabase_auth",
    passed: await migrationApplied("0017_supabase_auth"),
  });
  checks.push({
    name: "migration:0018_remove_legacy_password_reset",
    passed: await migrationApplied("0018_remove_legacy_password_reset"),
  });
  checks.push({
    name: "migration:0019_vendor_business_profile_sync",
    passed: await migrationApplied("0019_vendor_business_profile_sync"),
  });
  checks.push({
    name: "migration:0020_vendor_customer_ownership",
    passed: await migrationApplied("0020_vendor_customer_ownership"),
  });
  checks.push({
    name: "migration:0021_lock_down_public_data_api",
    passed: await migrationApplied("0021_lock_down_public_data_api"),
  });
  checks.push({
    name: "migration:0022_remove_ajo_groups",
    passed: await migrationApplied("0022_remove_ajo_groups"),
  });

  let failed = 0;
  for (const check of checks) {
    const status = check.passed ? "OK" : "MISSING";
    const details = check.details ? ` (${check.details})` : "";
    console.log(`[${status}] ${check.name}${details}`);
    if (!check.passed) failed += 1;
  }

  if (failed > 0) {
    console.error(`\nDB CHECK FAILED: ${failed} item(s) missing.`);
    process.exitCode = 1;
    return;
  }

  console.log("\nDB CHECK PASSED: dashboard database checklist is complete.");
}

main()
  .catch((error) => {
    console.error("DB CHECK ERROR:", error?.message ?? error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
