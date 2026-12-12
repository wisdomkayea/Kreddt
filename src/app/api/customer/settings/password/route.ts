import { ApiError, ok, withErrorHandling } from "@/lib/api-response";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { customerPasswordSchema } from "@/lib/validation/customerSettings";

type PasswordRow = { passwordHash: string };

export const GET = withErrorHandling(async () => {
  const session = await requireRole("CUSTOMER");
  const rows = await prisma.$queryRaw<{ passwordChangedAt: Date | null }[]>`
    SELECT "passwordChangedAt"
    FROM "User"
    WHERE "id" = ${session.sub} AND "role" = 'CUSTOMER'
    LIMIT 1
  `;

  if (!rows[0]) throw new ApiError("Customer account not found", 404);
  return ok({
    passwordChangedAt: rows[0].passwordChangedAt?.toISOString() ?? null,
  });
});

export const PATCH = withErrorHandling(async (req: Request) => {
  const session = await requireRole("CUSTOMER");
  const input = customerPasswordSchema.parse(await req.json());
  const rows = await prisma.$queryRaw<PasswordRow[]>`
    SELECT "passwordHash"
    FROM "User"
    WHERE "id" = ${session.sub} AND "role" = 'CUSTOMER'
    LIMIT 1
  `;

  if (!rows[0]) throw new ApiError("Customer account not found", 404);
  if (!(await verifyPassword(input.currentPassword, rows[0].passwordHash))) {
    throw new ApiError("Your current password is incorrect", 401);
  }

  const passwordHash = await hashPassword(input.newPassword);
  const updated = await prisma.$queryRaw<{ passwordChangedAt: Date }[]>`
    UPDATE "User"
    SET "passwordHash" = ${passwordHash},
        "passwordChangedAt" = NOW(),
        "updatedAt" = NOW()
    WHERE "id" = ${session.sub} AND "role" = 'CUSTOMER'
    RETURNING "passwordChangedAt"
  `;

  if (!updated[0]) throw new ApiError("Customer account not found", 404);
  return ok({ passwordChangedAt: updated[0].passwordChangedAt.toISOString() });
});
