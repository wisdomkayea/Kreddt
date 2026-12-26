import { ApiError, ok, withErrorHandling } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { vendorProfileSchema } from "@/lib/validation/vendorSettings";

export const dynamic = "force-dynamic";

export const GET = withErrorHandling(async () => {
  const session = await requireRole("VENDOR");
  const profile = await prisma.user.findFirst({
    where: { id: session.sub, role: "VENDOR" },
    select: { name: true, email: true, phone: true },
  });
  if (!profile) throw new ApiError("Vendor account not found", 404);
  return ok({ profile });
});

export const PATCH = withErrorHandling(async (request: Request) => {
  const session = await requireRole("VENDOR");
  const input = vendorProfileSchema.parse(await request.json());
  const profile = await prisma.user.updateMany({
    where: { id: session.sub, role: "VENDOR" },
    data: {
      name: input.fullName,
      phone: input.phone || null,
    },
  });
  if (profile.count !== 1) throw new ApiError("Vendor account not found", 404);

  const updatedProfile = await prisma.user.findUnique({
    where: { id: session.sub },
    select: { name: true, email: true, phone: true },
  });
  if (!updatedProfile) throw new ApiError("Vendor account not found", 404);
  return ok({ profile: updatedProfile });
});
