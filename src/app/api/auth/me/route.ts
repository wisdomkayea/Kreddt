import { withAuthErrorHandling, ok } from "@/lib/api-response";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export const GET = withAuthErrorHandling(async () => {
  const session = await getSession();
  return ok({ session });
});
