BEGIN;

DELETE FROM "AuditLog"
WHERE "entityType" IN ('Group', 'Contribution', 'Payout')
   OR "actorId" IN (
     SELECT "id"
     FROM "User"
     WHERE "role"::text IN ('ADMIN', 'MEMBER')
   );

DROP TABLE "Payout";
DROP TABLE "Contribution";
DROP TABLE "GroupMember";
DROP TABLE "Group";

DELETE FROM "User"
WHERE "role"::text IN ('ADMIN', 'MEMBER');

DROP TYPE "Frequency";
DROP TYPE "ContributionStatus";
DROP TYPE "PayoutStatus";

CREATE TYPE "Role_new" AS ENUM ('VENDOR', 'CUSTOMER');
ALTER TABLE "User"
  ALTER COLUMN "role" TYPE "Role_new"
  USING ("role"::text::"Role_new");
DROP TYPE "Role";
ALTER TYPE "Role_new" RENAME TO "Role";

COMMIT;
