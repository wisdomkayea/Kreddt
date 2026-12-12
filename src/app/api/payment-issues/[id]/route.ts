import { withErrorHandling, ok } from "@/lib/api-response";
import { requireRole } from "@/lib/session";
import { updatePaymentIssueStatusSchema } from "@/lib/validation/vendor";
import { updateVendorPaymentIssueStatus } from "@/services/paymentIssueService";

export const PATCH = withErrorHandling(
  async (req: Request, context: { params: { id: string } }) => {
    const session = await requireRole("VENDOR");
    const { status } = updatePaymentIssueStatusSchema.parse(await req.json());
    const issue = await updateVendorPaymentIssueStatus(
      session.sub,
      context.params.id,
      status,
    );
    return ok(issue);
  },
);
