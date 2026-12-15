import { ApiError, ok, withErrorHandling } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { customerPasswordSchema } from "@/lib/validation/customerSettings";
import { createClient } from "@/lib/server";

export const GET = withErrorHandling(async () => {
  const session = await requireRole("CUSTOMER");
  const profile = await prisma.user.findFirst({
    where: { id: session.sub, role: "CUSTOMER" },
    select: { passwordChangedAt: true },
  });
  if (!profile) throw new ApiError("Customer account not found", 404);
  return ok({
    passwordChangedAt: profile.passwordChangedAt?.toISOString() ?? null,
  });
});

export const PATCH = withErrorHandling(async (req: Request) => {
  const session = await requireRole("CUSTOMER");
  const input = customerPasswordSchema.parse(await req.json());
  const supabase = await createClient();
  const { data, error: userError } = await supabase.auth.getUser();
  if (userError || !data.user?.email) {
    throw new ApiError("Your session has expired. Sign in again.", 401);
  }

  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: data.user.email,
    password: input.currentPassword,
  });
  if (signInError) {
    throw new ApiError("Your current password is incorrect.", 401);
  }

  const { error: updateError } = await supabase.auth.updateUser({
    password: input.newPassword,
  });
  if (updateError) {
    throw new ApiError("Could not update your password. Please try again.", 400);
  }

  const updated = await prisma.user.update({
    where: { id: session.sub },
    data: { passwordChangedAt: new Date() },
    select: { passwordChangedAt: true },
  });
  return ok({ passwordChangedAt: updated.passwordChangedAt?.toISOString() ?? null });
});
