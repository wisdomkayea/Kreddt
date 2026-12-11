import { withErrorHandling, ok } from "@/lib/api-response";
import { requireRole } from "@/lib/session";
import { updateProductSchema } from "@/lib/validation/vendor";
import { updateProduct } from "@/services/vendorService";

export const PATCH = withErrorHandling(
  async (req: Request, context: { params: { id: string } }) => {
    const session = await requireRole("VENDOR");
    const input = updateProductSchema.parse(await req.json());
    const product = await updateProduct(session.sub, context.params.id, input);
    return ok(product);
  },
);
