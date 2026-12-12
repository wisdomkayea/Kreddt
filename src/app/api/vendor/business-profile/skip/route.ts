import { withErrorHandling, ok } from "@/lib/api-response";
import { requireRole } from "@/lib/session";
import { skipVendorVerification } from "@/services/vendorBusinessService";

export const POST = withErrorHandling(async () => {
  const session = await requireRole("VENDOR");
  await skipVendorVerification(session.sub);
  return ok({ verificationStatus: "SKIPPED" });
});
