export type PurchasePaymentStatus = "ACTIVE" | "COMPLETED" | "DEFAULTED";

export interface PurchasePayment {
  id: string;
  amount: string | number;
  paidAt: string;
  source?: "MANUAL" | "AUTO";
  reference?: string | null;
}

export interface PurchasedProduct {
  id: string;
  name: string;
  description: string | null;
  price: string | number;
  imageUrl: string | null;
}

export interface PurchaseItem {
  id: string;
  product: PurchasedProduct;
}

export interface PurchasePackage {
  id: string;
  name: string;
  description: string | null;
  baseTotal: string | number;
  discountAmount: string | number;
  finalTotal: string | number;
  items: PurchaseItem[];
}

export interface CustomerPurchase {
  id: string;
  createdAt: string;
  totalAmount: string | number;
  amountPaid: string | number;
  balance: string | number;
  downPaymentAmount: string | number;
  status: PurchasePaymentStatus;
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
  repaymentPreview?: {
    repaymentFrequency: "DAILY" | "WEEKLY" | "MONTHLY";
    numberOfInstallments: number;
    suggestedInstallmentAmount: number;
    estimatedMonthlyPayment: number;
    startDate: string;
    estimatedCompletionDate: string;
  } | null;
  product: PurchasedProduct & {
    kind: "STANDARD" | "PACKAGE";
    vendor: { name: string };
    sourcePackage: PurchasePackage | null;
  };
  payments: PurchasePayment[];
}
