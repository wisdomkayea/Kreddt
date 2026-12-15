import { ApiError, withAuthErrorHandling, ok } from "@/lib/api-response";
import { passwordResetRequestSchema } from "@/lib/validation/auth";
import { createClient } from "@/lib/server";
import { getAuthErrorMessage } from "@/lib/auth-errors";

export const POST = withAuthErrorHandling(async (request: Request) => {
  const input = passwordResetRequestSchema.parse(await request.json());
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin;
  const redirectTo = new URL("/auth/callback", siteUrl);
  redirectTo.searchParams.set("next", "/reset-password");
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(
    input.email.trim().toLowerCase(),
    { redirectTo: redirectTo.toString() },
  );
  if (error) {
    throw new ApiError(getAuthErrorMessage(error, "password-reset"), error.status || 400);
  }

  return ok({
    message: "If an account exists for that email, reset instructions have been sent.",
  });
});
