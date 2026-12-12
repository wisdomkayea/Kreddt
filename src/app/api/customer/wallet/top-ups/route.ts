import { ok, withErrorHandling } from "@/lib/api-response";
import { requireRole } from "@/lib/session";
import { demoWalletTopUpSchema } from "@/lib/validation/customerWallet";
import { simulateCustomerWalletTopUp } from "@/services/customerWalletService";

export const POST = withErrorHandling(async (req: Request) => {
  const session = await requireRole("CUSTOMER");
  const input = demoWalletTopUpSchema.parse(await req.json());
  return ok(
    await simulateCustomerWalletTopUp(
      session.sub,
      input.amount,
      input.requestId,
    ),
    201,
  );
});
