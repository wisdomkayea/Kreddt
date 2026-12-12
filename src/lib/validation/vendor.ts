import { z } from "zod";

export const createProductSchema = z.object({
  name: z.string().min(1).max(160),
  description: z.string().trim().max(2000).optional(),
  price: z.number().positive(),
  imageDataUrl: z
    .string()
    .startsWith("data:image/", "Product image must be an image file")
    .max(2_000_000, "Product image is too large")
    .optional(),
});

export const updateProductSchema = createProductSchema
  .extend({
    name: z.string().trim().min(1).max(160),
    clearImage: z.boolean().optional(),
  })
  .refine((input) => !(input.clearImage && input.imageDataUrl), {
    message: "Choose a new image or remove the current image",
    path: ["imageDataUrl"],
  });

export const createInstallmentSchema = z.object({
  productId: z.string().min(1),
  customerId: z.string().min(1).optional(),
  customerName: z.string().min(2).max(100),
  customerEmail: z.string().email(),
  totalAmount: z.number().positive().optional(),
  numberOfInstallments: z.number().int().min(1).max(60).optional(),
  repaymentFrequency: z.enum(["DAILY", "WEEKLY", "MONTHLY"]).optional(),
  startDate: z.string().datetime().optional(),
  downPaymentType: z.enum(["PERCENTAGE", "FIXED"]).optional(),
  downPaymentValue: z.number().min(0).optional(),
  policyTemplateId: z.string().min(1).optional(),
  deliveryReleaseType: z
    .enum([
      "AFTER_ALL_INSTALLMENTS",
      "AFTER_INSTALLMENT_COUNT",
      "AFTER_PERCENTAGE",
      "AFTER_MONTHS",
    ])
    .optional(),
  deliveryReleaseInstallment: z.number().int().min(1).max(60).optional(),
  deliveryReleasePercentage: z.number().min(1).max(100).optional(),
  deliveryReleaseMonths: z.number().int().min(1).max(60).optional(),
  deliveryMethod: z.enum(["PICKUP", "DELIVERY"]).optional(),
  pickupLocation: z.string().trim().max(300).optional(),
  deliveryAddress: z.string().trim().max(500).optional(),
  expectedDeliveryDate: z.string().datetime().optional(),
  deliveryFee: z.number().min(0).optional(),
  deliveryInstructions: z.string().trim().max(1000).optional(),
  recipientIsProxy: z.boolean().optional(),
  recipientName: z.string().trim().max(120).optional(),
  recipientPhone: z.string().trim().max(30).optional(),
}).superRefine((input, context) => {
  if (
    input.deliveryReleaseType === "AFTER_INSTALLMENT_COUNT" &&
    input.deliveryReleaseInstallment === undefined
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["deliveryReleaseInstallment"],
      message: "Choose the installment release milestone",
    });
  }
  if (
    input.deliveryReleaseType === "AFTER_INSTALLMENT_COUNT" &&
    input.deliveryReleaseInstallment !== undefined &&
    input.deliveryReleaseInstallment > (input.numberOfInstallments ?? 60)
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["deliveryReleaseInstallment"],
      message: "Release milestone cannot exceed the plan length",
    });
  }
  if (
    input.deliveryReleaseType === "AFTER_PERCENTAGE" &&
    input.deliveryReleasePercentage === undefined
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["deliveryReleasePercentage"],
      message: "Enter the required payment percentage",
    });
  }
  if (
    input.deliveryReleaseType === "AFTER_MONTHS" &&
    input.deliveryReleaseMonths !== undefined &&
    input.deliveryReleaseMonths > (input.numberOfInstallments ?? 60)
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["deliveryReleaseMonths"],
      message: "Release period cannot exceed the plan length",
    });
  }
  if (
    input.deliveryReleaseType === "AFTER_MONTHS" &&
    input.deliveryReleaseMonths === undefined
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["deliveryReleaseMonths"],
      message: "Choose the required number of months",
    });
  }
  if (
    input.deliveryMethod === "PICKUP" &&
    !input.pickupLocation?.trim()
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["pickupLocation"],
      message: "Enter the pickup location",
    });
  }
  if (
    input.deliveryMethod === "DELIVERY" &&
    !input.deliveryAddress?.trim()
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["deliveryAddress"],
      message: "Enter the delivery address",
    });
  }
  if (
    input.recipientIsProxy &&
    (!input.recipientName?.trim() || !input.recipientPhone?.trim())
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["recipientName"],
      message: "Enter the recipient's name and phone number",
    });
  }
});

export const recordPaymentSchema = z.object({
  installmentId: z.string().min(1),
  amount: z.number().positive(),
  date: z.string().optional(),
  method: z.enum(["Cash", "Transfer"]).optional(),
  reference: z.string().min(1).max(120).optional(),
});

export const createPaymentIssueSchema = z.object({
  paymentId: z.string().min(1),
  reason: z.enum([
    "AMOUNT_INCORRECT",
    "NOT_MY_PAYMENT",
    "DUPLICATE_PAYMENT",
    "WRONG_PURCHASE",
    "DATE_OR_METHOD_INCORRECT",
    "OTHER",
  ]),
  details: z.string().trim().max(2000).optional(),
  attachmentDataUrl: z
    .string()
    .regex(
      /^data:(image\/(png|jpeg|gif)|application\/pdf);base64,[A-Za-z0-9+/=]+$/,
      "Attachment must be a PNG, JPG, GIF, or PDF file",
    )
    .max(14_000_000, "Attachment must be 10 MB or smaller")
    .optional(),
});

export const updatePaymentIssueStatusSchema = z.object({
  status: z.enum(["UNDER_REVIEW", "RESOLVED", "DECLINED"]),
});

export const createWithdrawalSchema = z.object({
  amount: z.number().positive(),
  bankName: z.string().min(2).max(120),
  accountNumber: z.string().min(4).max(20),
  accountName: z.string().min(2).max(120).optional(),
});

export const createVendorCustomerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(7).max(20),
});

export const createProductPackageSchema = z.object({
  name: z.string().min(2).max(120),
  description: z.string().trim().max(2000).optional(),
  productIds: z.array(z.string().min(1)).min(1).max(100),
  pricingMode: z.enum(["NO_DISCOUNT", "DISCOUNT", "MANUAL"]),
  discountPercent: z.number().min(0).max(100).optional(),
  finalPrice: z.number().positive().optional(),
});

export const updateProductPackageSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).optional(),
});

export const createPolicyTemplateSchema = z.object({
  name: z.string().min(2).max(120),
  content: z.string().min(20).max(5000),
});

export const updatePolicyTemplateSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  content: z.string().min(20).max(5000).optional(),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type CreateInstallmentInput = z.infer<typeof createInstallmentSchema>;
export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;
export type CreateWithdrawalInput = z.infer<typeof createWithdrawalSchema>;
export type CreateVendorCustomerInput = z.infer<
  typeof createVendorCustomerSchema
>;
export type CreateProductPackageInput = z.infer<
  typeof createProductPackageSchema
>;
export type UpdateProductPackageInput = z.infer<
  typeof updateProductPackageSchema
>;
export type CreatePolicyTemplateInput = z.infer<
  typeof createPolicyTemplateSchema
>;
export type UpdatePolicyTemplateInput = z.infer<
  typeof updatePolicyTemplateSchema
>;
