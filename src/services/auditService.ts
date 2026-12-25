import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

/**
 * Records an immutable audit entry for a financial action.
 * Financial and account mutations should call this.
 */
export async function logAudit(params: {
  actorId: string;
  action: string;
  entityType:
    | "Payment"
    | "Installment"
    | "Product"
    | "WalletWithdrawal"
    | "User";
  entityId: string;
  metadata?: Prisma.InputJsonValue;
}) {
  await prisma.auditLog.create({
    data: {
      actorId: params.actorId,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      metadata: params.metadata ?? ({} as Prisma.InputJsonObject),
    },
  });
}
