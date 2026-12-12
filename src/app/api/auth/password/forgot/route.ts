import { withErrorHandling, ok } from "@/lib/api-response";
import { passwordResetRequestSchema } from "@/lib/validation/auth";
import { requestPasswordReset } from "@/services/passwordResetService";

export const POST = withErrorHandling(async (request: Request) => {
  const input = passwordResetRequestSchema.parse(await request.json());
  await requestPasswordReset(input.email);
  return ok({
    message: "If an account exists for that email, reset instructions have been sent.",
  });
});
