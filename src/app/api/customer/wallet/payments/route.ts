import { ok, withErrorHandling } from "@/lib/api-response";
import { requireRole } from "@/lib/session";
import { walletInstallmentPaymentSchema } from "@/lib/validation/customerWallet";
import { payInstallmentFromCustomerWallet } from "@/services/customerWalletService";

export const POST = withErrorHandling(async (req: Request) => {
  const session = await requireRole("CUSTOMER");
  const input = walletInstallmentPaymentSchema.parse(await req.json());
  return ok(
    await payInstallmentFromCustomerWallet(
      session.sub,
      input.installmentId,
      input.amount,
      input.requestId,
    ),
    201,
  );
});
