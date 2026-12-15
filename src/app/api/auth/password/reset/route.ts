import { ApiError, withAuthErrorHandling, ok } from "@/lib/api-response";
import { passwordResetSchema } from "@/lib/validation/auth";
import { createClient } from "@/lib/server";
import { prisma } from "@/lib/prisma";
import { getAuthErrorMessage } from "@/lib/auth-errors";

export const POST = withAuthErrorHandling(async (request: Request) => {
  const input = passwordResetSchema.parse(await request.json());
  const supabase = await createClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    throw new ApiError("This reset link is invalid or has expired.", 401);
  }
  const profile = await prisma.user.findUnique({
    where: { supabaseUserId: userData.user.id },
    select: { id: true },
  });
  if (!profile) {
    throw new ApiError("Your Kreddt profile could not be found.", 404);
  }

  const { error } = await supabase.auth.updateUser({ password: input.password });
  if (error) {
    throw new ApiError(getAuthErrorMessage(error, "update-password"), error.status || 400);
  }

  await prisma.user.update({
    where: { id: profile.id },
    data: { passwordChangedAt: new Date() },
  });

  return ok({ message: "Your password has been reset successfully." });
});
