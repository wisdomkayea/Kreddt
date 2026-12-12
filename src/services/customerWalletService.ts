import { randomUUID } from "crypto";
import { Prisma } from "@prisma/client";
import { ApiError } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";

const DEMO_WALLET_ENABLED = process.env.DEMO_WALLET_ENABLED === "true";

function requestReference(prefix: "DEMO" | "KRD", requestId: string) {
  return `${prefix}-${requestId.replace(/-/g, "").toUpperCase()}`;
}

function isUniqueConstraintError(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

class DuplicateWalletPaymentRequest extends Error {}

async function replayDemoTopUp(
  customerId: string,
  reference: string,
  amount: number,
) {
  const transaction = await prisma.customerWalletTransaction.findUnique({
    where: { reference },
    include: { wallet: true },
  });
  if (!transaction) return null;
  if (
    transaction.wallet.customerId !== customerId ||
    transaction.type !== "DEMO_TOP_UP" ||
    Math.abs(Number(transaction.amount) - amount) > 0.001
  ) {
    throw new ApiError("This demo top-up request has already been used", 409);
  }
  return {
    balance: Number(transaction.wallet.balance),
    demoEnabled: DEMO_WALLET_ENABLED,
    transaction: {
      id: transaction.id,
      type: transaction.type,
      amount: Number(transaction.amount),
      reference: transaction.reference,
      memo: transaction.memo,
      createdAt: transaction.createdAt.toISOString(),
    },
  };
}

async function replayWalletPayment(
  customerId: string,
  installmentId: string,
  amount: number,
  reference: string,
) {
  const transaction = await prisma.customerWalletTransaction.findUnique({
    where: { reference },
    include: {
      wallet: true,
      payment: { include: { installment: true } },
    },
  });
  if (!transaction) return null;
  const payment = transaction.payment;
  if (
    transaction.wallet.customerId !== customerId ||
    transaction.type !== "INSTALLMENT_PAYMENT" ||
    !payment ||
    payment.installmentId !== installmentId ||
    Math.abs(Number(payment.amount) - amount) > 0.001
  ) {
    throw new ApiError("This wallet payment request has already been used", 409);
  }
  return {
    balance: Number(transaction.wallet.balance),
    demoEnabled: DEMO_WALLET_ENABLED,
    installment: {
      id: payment.installment.id,
      amountPaid: Number(payment.installment.amountPaid),
      balance: Number(payment.installment.balance),
      status: payment.installment.status,
    },
    payment: {
      id: payment.id,
      amount: Number(payment.amount),
      paidAt: payment.paidAt.toISOString(),
      method: payment.method,
      source: payment.source,
      reference: payment.reference,
    },
    transaction: {
      id: transaction.id,
      type: transaction.type,
      amount: Number(transaction.amount),
      reference: transaction.reference,
      memo: transaction.memo,
      createdAt: transaction.createdAt.toISOString(),
    },
  };
}

export async function getCustomerWallet(customerId: string) {
  const wallet = await prisma.customerWallet.upsert({
    where: { customerId },
    create: { customerId },
    update: {},
  });
  const transactions = await prisma.customerWalletTransaction.findMany({
    where: { walletId: wallet.id },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: {
      id: true,
      type: true,
      amount: true,
      reference: true,
      memo: true,
      createdAt: true,
    },
  });

  return {
    balance: Number(wallet.balance),
    demoEnabled: DEMO_WALLET_ENABLED,
    transactions: transactions.map((transaction) => ({
      ...transaction,
      amount: Number(transaction.amount),
      createdAt: transaction.createdAt.toISOString(),
    })),
  };
}

export async function simulateCustomerWalletTopUp(
  customerId: string,
  amount: number,
  requestId: string,
) {
  if (!DEMO_WALLET_ENABLED) {
    throw new ApiError(
      "Demo wallet top-ups are disabled outside the demo environment",
      403,
    );
  }

  const decimalAmount = new Prisma.Decimal(amount);
  const reference = requestReference("DEMO", requestId);
  const previous = await replayDemoTopUp(customerId, reference, amount);
  if (previous) return previous;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const wallet = await tx.customerWallet.upsert({
        where: { customerId },
        create: { customerId },
        update: {},
      });
      const updatedWallet = await tx.customerWallet.update({
        where: { id: wallet.id },
        data: { balance: { increment: decimalAmount } },
      });
      const transaction = await tx.customerWalletTransaction.create({
        data: {
          walletId: wallet.id,
          type: "DEMO_TOP_UP",
          amount: decimalAmount,
          reference,
          memo: "Simulated demo wallet top-up",
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: customerId,
          action: "DEMO_WALLET_TOP_UP",
          entityType: "User",
          entityId: customerId,
          metadata: { amount, reference, simulated: true },
        },
      });
      return { wallet: updatedWallet, transaction };
    });

    return {
      balance: Number(result.wallet.balance),
      demoEnabled: DEMO_WALLET_ENABLED,
      transaction: {
        ...result.transaction,
        amount: Number(result.transaction.amount),
        createdAt: result.transaction.createdAt.toISOString(),
      },
    };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      const replay = await replayDemoTopUp(customerId, reference, amount);
      if (replay) return replay;
    }
    throw error;
  }
}

export async function payInstallmentFromCustomerWallet(
  customerId: string,
  installmentId: string,
  amount: number,
  requestId: string,
) {
  const decimalAmount = new Prisma.Decimal(amount);
  const paymentId = randomUUID();
  const reference = requestReference("KRD", requestId);
  const previous = await replayWalletPayment(
    customerId,
    installmentId,
    amount,
    reference,
  );
  if (previous) return previous;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const planRows = await tx.$queryRaw<
        Array<{
          id: string;
          balance: unknown;
          policyTemplateContent: string | null;
          policyAcceptedAt: Date | null;
        }>
      >`
        SELECT "id", "balance", "policyTemplateContent", "policyAcceptedAt"
        FROM "Installment"
        WHERE "id" = ${installmentId} AND "customerId" = ${customerId}
        FOR UPDATE
      `;
      const plan = planRows[0];
      if (!plan) throw new ApiError("Installment plan not found", 404);
      if (
        await tx.customerWalletTransaction.findUnique({
          where: { reference },
          select: { id: true },
        })
      ) {
        throw new DuplicateWalletPaymentRequest();
      }

      const planBalance = Number(plan.balance);
      if (planBalance <= 0) {
        throw new ApiError("This installment plan is already paid in full", 409);
      }
      if (amount > planBalance) {
        throw new ApiError("Payment exceeds the outstanding installment balance", 422);
      }
      if (plan.policyTemplateContent?.trim() && !plan.policyAcceptedAt) {
        throw new ApiError(
          "Accept the installment agreement before making a payment",
          409,
        );
      }

      const wallet = await tx.customerWallet.findUnique({
        where: { customerId },
      });
      if (!wallet) {
        throw new ApiError("Your Kreddt Wallet has no available balance", 409);
      }
      if (
        !DEMO_WALLET_ENABLED &&
        await tx.customerWalletTransaction.findFirst({
          where: { walletId: wallet.id, type: "DEMO_TOP_UP" },
          select: { id: true },
        })
      ) {
        throw new ApiError(
          "Demo wallet funds cannot be used outside the demo environment",
          403,
        );
      }

      const lockedWallet = await tx.$queryRaw<Array<{ balance: unknown }>>`
        SELECT "balance" FROM "CustomerWallet" WHERE "id" = ${wallet.id} FOR UPDATE
      `;
      const walletBalance = Number(lockedWallet[0]?.balance ?? 0);
      if (walletBalance < amount) {
        throw new ApiError(
          "Your Kreddt Wallet balance is not enough for this payment",
          409,
        );
      }

      const newBalance = Math.max(0, planBalance - amount);
      const updatedWallet = await tx.customerWallet.update({
        where: { id: wallet.id },
        data: { balance: { decrement: decimalAmount } },
      });
      const updatedInstallment = await tx.installment.update({
        where: { id: installmentId },
        data: {
          amountPaid: { increment: decimalAmount },
          balance: { decrement: decimalAmount },
          status: newBalance === 0 ? "COMPLETED" : "ACTIVE",
        },
      });
      const payment = await tx.payment.create({
        data: {
          id: paymentId,
          installmentId,
          amount: decimalAmount,
          method: "WALLET",
          source: "MANUAL",
          reference,
        },
      });
      const transaction = await tx.customerWalletTransaction.create({
        data: {
          walletId: wallet.id,
          paymentId: payment.id,
          type: "INSTALLMENT_PAYMENT",
          amount: decimalAmount,
          reference,
          memo: `Payment toward ${installmentId}`,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: customerId,
          action: "WALLET_PAYMENT_RECORDED",
          entityType: "Payment",
          entityId: payment.id,
          metadata: {
            installmentId,
            amount,
            reference,
            newBalance: Number(updatedInstallment.balance),
            walletBalance: Number(updatedWallet.balance),
            method: "WALLET",
            source: "MANUAL",
          },
        },
      });

      return { wallet: updatedWallet, installment: updatedInstallment, payment, transaction };
    });

    return {
      balance: Number(result.wallet.balance),
      demoEnabled: DEMO_WALLET_ENABLED,
      installment: {
        id: result.installment.id,
        amountPaid: Number(result.installment.amountPaid),
        balance: Number(result.installment.balance),
        status: result.installment.status,
      },
      payment: {
        id: result.payment.id,
        amount: Number(result.payment.amount),
        paidAt: result.payment.paidAt.toISOString(),
        method: result.payment.method,
        source: result.payment.source,
        reference: result.payment.reference,
      },
      transaction: {
        id: result.transaction.id,
        type: result.transaction.type,
        amount: Number(result.transaction.amount),
        reference: result.transaction.reference,
        memo: result.transaction.memo,
        createdAt: result.transaction.createdAt.toISOString(),
      },
    };
  } catch (error) {
    if (
      error instanceof DuplicateWalletPaymentRequest ||
      isUniqueConstraintError(error)
    ) {
      const replay = await replayWalletPayment(
        customerId,
        installmentId,
        amount,
        reference,
      );
      if (replay) return replay;
    }
    throw error;
  }
}
