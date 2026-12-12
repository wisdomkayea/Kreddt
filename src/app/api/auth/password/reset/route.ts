import { withErrorHandling, ok } from "@/lib/api-response";
import { passwordResetSchema } from "@/lib/validation/auth";
import { resetPassword } from "@/services/passwordResetService";

export const POST = withErrorHandling(async (request: Request) => {
  const input = passwordResetSchema.parse(await request.json());
  await resetPassword(input.token, input.password);
  return ok({ message: "Your password has been reset successfully." });
});
