import { withErrorHandling, ok, fail } from "@/lib/api-response";
import { requireSession } from "@/lib/session";
import { getVendorDashboard } from "@/services/vendorService";

export const dynamic = "force-dynamic";

export const GET = withErrorHandling(async () => {
  const session = await requireSession();
  if (session.role === "VENDOR") {
    return ok(await getVendorDashboard(session.sub));
  }
  return fail("Dashboard not available for this role", 400);
});
