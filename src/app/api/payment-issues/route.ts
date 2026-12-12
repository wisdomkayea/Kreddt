import { withErrorHandling, ok } from "@/lib/api-response";
import { requireRole } from "@/lib/session";
import { createPaymentIssueSchema } from "@/lib/validation/vendor";
import {
  createCustomerPaymentIssue,
  listCustomerPaymentIssues,
} from "@/services/paymentIssueService";

export const GET = withErrorHandling(async () => {
  const session = await requireRole("CUSTOMER");
  const issues = await listCustomerPaymentIssues(session.sub);
  return ok(issues);
});

export const POST = withErrorHandling(async (req: Request) => {
  const session = await requireRole("CUSTOMER");
  const input = createPaymentIssueSchema.parse(await req.json());
  const issue = await createCustomerPaymentIssue(session.sub, input);
  return ok(issue, 201);
});
