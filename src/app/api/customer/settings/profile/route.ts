import { withErrorHandling, ApiError, ok } from "@/lib/api-response";
import { SESSION_COOKIE, signSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { customerProfileSchema } from "@/lib/validation/customerSettings";

type CustomerProfileRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  createdAt: Date;
  passwordChangedAt: Date | null;
};

async function getCustomerProfile(userId: string) {
  const rows = await prisma.$queryRaw<CustomerProfileRow[]>`
    SELECT "id", "name", "email", "phone", "avatarUrl", "createdAt", "passwordChangedAt"
    FROM "User"
    WHERE "id" = ${userId} AND "role" = 'CUSTOMER'
    LIMIT 1
  `;

  if (!rows[0]) throw new ApiError("Customer account not found", 404);
  return rows[0];
}

export const GET = withErrorHandling(async () => {
  const session = await requireRole("CUSTOMER");
  return ok({ profile: await getCustomerProfile(session.sub) });
});

export const PATCH = withErrorHandling(async (req: Request) => {
  const session = await requireRole("CUSTOMER");
  const input = customerProfileSchema.parse(await req.json());
  const name = [input.firstName, input.lastName].filter(Boolean).join(" ");

  const updated = await prisma.$executeRaw`
    UPDATE "User"
    SET "name" = ${name},
        "phone" = ${input.phone || null},
        "avatarUrl" = ${input.avatarUrl},
        "updatedAt" = NOW()
    WHERE "id" = ${session.sub} AND "role" = 'CUSTOMER'
  `;

  if (updated !== 1) throw new ApiError("Customer account not found", 404);

  const profile = await getCustomerProfile(session.sub);
  const updatedSession = {
    sub: profile.id,
    email: profile.email,
    role: session.role,
    name: profile.name,
  };
  const token = await signSession(updatedSession);
  const response = ok({ profile, session: updatedSession });
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
});
