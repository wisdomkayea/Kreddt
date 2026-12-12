import { z } from "zod";

const walletAmount = z
  .number()
  .positive()
  .max(5_000_000)
  .refine((amount) => Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-8, {
    message: "Amount can have no more than two decimal places",
  });

export const demoWalletTopUpSchema = z.object({
  amount: walletAmount,
  requestId: z.string().uuid(),
});

export const walletInstallmentPaymentSchema = z.object({
  installmentId: z.string().min(1),
  amount: walletAmount,
  requestId: z.string().uuid(),
});
