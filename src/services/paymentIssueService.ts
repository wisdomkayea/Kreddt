import { ApiError } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { randomUUID } from "crypto";

type PaymentIssueReason =
  | "AMOUNT_INCORRECT"
  | "NOT_MY_PAYMENT"
  | "DUPLICATE_PAYMENT"
  | "WRONG_PURCHASE"
  | "DATE_OR_METHOD_INCORRECT"
  | "OTHER";

type PaymentIssueStatus =
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "RESOLVED"
  | "DECLINED";

export async function listCustomerPaymentIssues(customerId: string) {
  return prisma.$queryRaw<
    Array<{
      id: string;
      paymentId: string;
      reason: PaymentIssueReason;
      details: string | null;
      status: PaymentIssueStatus;
      createdAt: Date;
      updatedAt: Date;
    }>
  >`
    SELECT "id", "paymentId", "reason", "details", "status", "createdAt", "updatedAt"
    FROM "PaymentIssue"
    WHERE "customerId" = ${customerId}
    ORDER BY "createdAt" DESC
  `;
}

export async function createCustomerPaymentIssue(
  customerId: string,
  input: {
    paymentId: string;
    reason: PaymentIssueReason;
    details?: string;
    attachmentDataUrl?: string;
  },
) {
  const issueId = randomUUID();
  const issue = await prisma.$transaction(async (tx) => {
    const payment = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT p."id"
      FROM "Payment" p
      JOIN "Installment" i ON i."id" = p."installmentId"
      WHERE p."id" = ${input.paymentId}
        AND i."customerId" = ${customerId}
      FOR UPDATE OF p
    `;

    if (payment.length === 0) {
      throw new ApiError("Payment not found", 404);
    }

    const activeIssue = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id"
      FROM "PaymentIssue"
      WHERE "paymentId" = ${input.paymentId}
        AND "customerId" = ${customerId}
        AND "status" IN ('SUBMITTED', 'UNDER_REVIEW')
      LIMIT 1
    `;

    if (activeIssue.length > 0) {
      throw new ApiError(
        "A report for this payment is already being reviewed",
        409,
      );
    }

    const inserted = await tx.$queryRaw<
      Array<{
        id: string;
        paymentId: string;
        reason: PaymentIssueReason;
        details: string | null;
        status: PaymentIssueStatus;
        createdAt: Date;
        updatedAt: Date;
      }>
    >`
      INSERT INTO "PaymentIssue" (
        "id",
        "paymentId",
        "customerId",
        "reason",
        "details",
        "attachmentDataUrl",
        "status",
        "createdAt",
        "updatedAt"
      )
      VALUES (
        ${issueId},
        ${input.paymentId},
        ${customerId},
        CAST(${input.reason} AS "PaymentIssueReason"),
        ${input.details?.trim() || null},
        ${input.attachmentDataUrl ?? null},
        CAST('SUBMITTED' AS "PaymentIssueStatus"),
        NOW(),
        NOW()
      )
      RETURNING
        "id",
        "paymentId",
        "reason",
        "details",
        "status",
        "createdAt",
        "updatedAt"
    `;
    const created = inserted[0];
    await tx.auditLog.create({
      data: {
        actorId: customerId,
        action: "CUSTOMER_PAYMENT_ISSUE_SUBMITTED",
        entityType: "Payment",
        entityId: created.paymentId,
        metadata: {
          paymentIssueId: created.id,
          reason: created.reason,
        },
      },
    });
    return created;
  });

  return issue;
}

export async function updateVendorPaymentIssueStatus(
  vendorId: string,
  issueId: string,
  status: Exclude<PaymentIssueStatus, "SUBMITTED">,
) {
  const issueRows = await prisma.$queryRaw<
    Array<{ id: string; paymentId: string; status: PaymentIssueStatus }>
  >`
    SELECT pi."id", pi."paymentId", pi."status"
    FROM "PaymentIssue" pi
    JOIN "Payment" p ON p."id" = pi."paymentId"
    JOIN "Installment" i ON i."id" = p."installmentId"
    JOIN "Product" pr ON pr."id" = i."productId"
    WHERE pi."id" = ${issueId}
      AND pr."vendorId" = ${vendorId}
    LIMIT 1
  `;
  const issue = issueRows[0];

  if (!issue) {
    throw new ApiError("Payment issue not found", 404);
  }

  if (issue.status === "RESOLVED" || issue.status === "DECLINED") {
    throw new ApiError("This payment issue is already closed", 409);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const updatedRows = await tx.$queryRaw<
      Array<{ id: string; status: PaymentIssueStatus; updatedAt: Date }>
    >`
      UPDATE "PaymentIssue"
      SET "status" = CAST(${status} AS "PaymentIssueStatus"),
          "updatedAt" = NOW()
      WHERE "id" = ${issue.id}
        AND "status" IN ('SUBMITTED', 'UNDER_REVIEW')
      RETURNING "id", "status", "updatedAt"
    `;
    const result = updatedRows[0];
    if (!result) {
      throw new ApiError("This payment issue is already closed", 409);
    }

    await tx.auditLog.create({
      data: {
        actorId: vendorId,
        action: "CUSTOMER_PAYMENT_ISSUE_STATUS_UPDATED",
        entityType: "Payment",
        entityId: issue.paymentId,
        metadata: {
          paymentIssueId: result.id,
          previousStatus: issue.status,
          status: result.status,
        },
      },
    });
    return result;
  });

  return updated;
}
