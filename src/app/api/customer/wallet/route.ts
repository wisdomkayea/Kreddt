import { ok, withErrorHandling } from "@/lib/api-response";
import { requireRole } from "@/lib/session";
import { getCustomerWallet } from "@/services/customerWalletService";

export const GET = withErrorHandling(async () => {
  const session = await requireRole("CUSTOMER");
  return ok(await getCustomerWallet(session.sub));
});
