export type PaymentMethod = "CASH" | "TRANSFER" | "SYSTEM" | "WALLET";
export type PaymentSource = "MANUAL" | "AUTO";
export type PaymentIssueReason =
  | "AMOUNT_INCORRECT"
  | "NOT_MY_PAYMENT"
  | "DUPLICATE_PAYMENT"
  | "WRONG_PURCHASE"
  | "DATE_OR_METHOD_INCORRECT"
  | "OTHER";
export type PaymentIssueStatus =
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "RESOLVED"
  | "DECLINED";

export interface CustomerPayment {
  id: string;
  amount: string | number;
  paidAt: string;
  method: PaymentMethod;
  source: PaymentSource;
  reference: string | null;
}

export interface PaymentProduct {
  id: string;
  name: string;
  description: string | null;
  price: string | number;
  imageUrl: string | null;
  kind: "STANDARD" | "PACKAGE";
  vendor: { name: string };
  sourcePackage: {
    id: string;
    name: string;
    description: string | null;
    baseTotal: string | number;
    discountAmount: string | number;
    finalTotal: string | number;
    items: Array<{
      id: string;
      product: {
        id: string;
        name: string;
        description: string | null;
        price: string | number;
        imageUrl: string | null;
      };
    }>;
  } | null;
}

export interface CustomerInstallment {
  id: string;
  totalAmount: string | number;
  amountPaid: string | number;
  balance: string | number;
  downPaymentAmount: string | number;
  status: "ACTIVE" | "COMPLETED" | "DEFAULTED";
  createdAt: string;
  updatedAt: string;
  deliveryReleaseType:
    | "AFTER_ALL_INSTALLMENTS"
    | "AFTER_INSTALLMENT_COUNT"
    | "AFTER_PERCENTAGE"
    | "AFTER_MONTHS";
  deliveryReleaseInstallment: number | null;
  deliveryReleasePercentage: string | number | null;
  deliveryReleaseMonths: number | null;
  deliveryMethod: "PICKUP" | "DELIVERY" | null;
  pickupLocation: string | null;
  deliveryAddress: string | null;
  expectedDeliveryDate: string | null;
  deliveryFee: string | number;
  deliveryInstructions: string | null;
  recipientIsProxy: boolean;
  recipientName: string | null;
  recipientPhone: string | null;
  policyTemplateName: string | null;
  policyTemplateContent: string | null;
  policyAppliedAt: string | null;
  policyAcceptedAt: string | null;
  repaymentPreview: {
    repaymentFrequency: "DAILY" | "WEEKLY" | "MONTHLY";
    numberOfInstallments: number;
    suggestedInstallmentAmount: number;
    estimatedMonthlyPayment: number;
    startDate: string;
    estimatedCompletionDate: string;
  } | null;
  product: PaymentProduct;
  payments: CustomerPayment[];
}

export interface CustomerPaymentIssue {
  id: string;
  paymentId: string;
  reason: PaymentIssueReason;
  details: string | null;
  status: PaymentIssueStatus;
  createdAt: string;
  updatedAt: string;
}
