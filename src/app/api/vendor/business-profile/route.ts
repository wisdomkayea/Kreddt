import { withErrorHandling, ok } from "@/lib/api-response";
import { requireRole } from "@/lib/session";
import { vendorBusinessProfileDraftSchema } from "@/lib/validation/vendorBusinessProfile";
import {
  getVendorBusinessProfile,
  saveVendorBusinessProfile,
} from "@/services/vendorBusinessService";

export const dynamic = "force-dynamic";

export const GET = withErrorHandling(async () => {
  const session = await requireRole("VENDOR");
  return ok({ profile: await getVendorBusinessProfile(session.sub) });
});

export const PUT = withErrorHandling(async (request: Request) => {
  const session = await requireRole("VENDOR");
  const input = vendorBusinessProfileDraftSchema.parse(await request.json());
  const profile = await saveVendorBusinessProfile(session.sub, input);
  return ok({ profile });
});
