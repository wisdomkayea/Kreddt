import { withErrorHandling, ok } from "@/lib/api-response";
import { requireRole } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { updateProductPackageSchema } from "@/lib/validation/vendor";
import { updateProductPackage } from "@/services/vendorService";

export const GET = withErrorHandling(async (_req: Request, ctx: { params: { id: string } }) => {
  const session = await requireRole("VENDOR");
  const packageId = ctx.params.id;

  const pkg = await prisma.productPackage.findFirst({
    where: { id: packageId, vendorId: session.sub },
    include: {
      items: {
        where: { product: { vendorId: session.sub } },
        include: {
          product: {
            select: { id: true, name: true, price: true, imageUrl: true, createdAt: true },
          },
        },
      },
    },
  });

  if (!pkg) {
    return ok(null, 404);
  }

  const packageProduct = pkg.packageProductId
    ? await prisma.product.findFirst({
        where: { id: pkg.packageProductId, vendorId: session.sub },
        select: {
          id: true,
          name: true,
          price: true,
          description: true,
          imageUrl: true,
          createdAt: true,
        },
      })
    : null;

  return ok({
    id: pkg.id,
    name: pkg.name,
    description: pkg.description,
    baseTotal: Number(pkg.baseTotal ?? 0),
    discountAmount: Number(pkg.discountAmount ?? 0),
    finalTotal: Number(pkg.finalTotal ?? 0),
    packageProductId: pkg.packageProductId,
    createdAt: pkg.createdAt.toISOString(),
    packageProduct,
    items: pkg.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      product: {
        id: item.product.id,
        name: item.product.name,
        price: Number(item.product.price ?? 0),
        imageUrl: item.product.imageUrl,
        createdAt: item.product.createdAt.toISOString(),
      },
    })),
  });
});

export const PATCH = withErrorHandling(
  async (req: Request, ctx: { params: { id: string } }) => {
    const session = await requireRole("VENDOR");
    const input = updateProductPackageSchema.parse(await req.json());
    const updated = await updateProductPackage(
      session.sub,
      ctx.params.id,
      input,
    );
    return ok(updated);
  },
);
