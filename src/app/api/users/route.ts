import { ApiError, withErrorHandling, ok } from "@/lib/api-response";
import { requireSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Lightweight directory lookup used when adding group members or assigning installments. */
export const GET = withErrorHandling(async (req: Request) => {
  const session = await requireSession();
  const url = new URL(req.url);
  const role = url.searchParams.get("role") ?? undefined;
  const q = url.searchParams.get("q") ?? undefined;

  if (session.role === "VENDOR" && role === "CUSTOMER") {
    const customers = await prisma.vendorCustomer.findMany({
      where: {
        vendorId: session.sub,
        customer: { is: { role: "CUSTOMER" } },
        OR: q
          ? [
              { displayName: { contains: q, mode: "insensitive" } },
              {
                customer: {
                  is: { email: { contains: q, mode: "insensitive" } },
                },
              },
            ]
          : undefined,
      },
      orderBy: { createdAt: "desc" },
      select: {
        displayName: true,
        phone: true,
        customer: {
          select: { id: true, email: true, role: true },
        },
      },
      take: 200,
    });

    return ok(
      customers.map(({ customer, displayName, phone }) => ({
        ...customer,
        name: displayName,
        phone,
      })),
    );
  }

  if (
    (session.role === "ADMIN" || session.role === "MEMBER") &&
    role === "MEMBER"
  ) {
    const users = await prisma.user.findMany({
      where: {
        role: "MEMBER",
        OR: q
          ? [
              { name: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
            ]
          : undefined,
      },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, email: true, role: true },
      take: 200,
    });
    return ok(users);
  }

  throw new ApiError("You cannot access this user directory", 403);
});
