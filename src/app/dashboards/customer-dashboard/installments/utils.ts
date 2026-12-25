import type { CustomerInstallment } from "../payment/types";

export type ScheduleStatus = "PAID" | "DUE_SOON" | "UPCOMING" | "OVERDUE";
export type PlanDisplayStatus = "IN_PROGRESS" | "OVERDUE" | "COMPLETED";

export interface ScheduledInstallment {
  number: number;
  count: number;
  amount: number;
  paidAmount: number;
  dueDate: Date;
  recordedAt: string | null;
  status: ScheduleStatus;
}

export function numericAmount(value: string | number | null | undefined) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatNaira(value: string | number | null | undefined) {
  return `₦${numericAmount(value).toLocaleString("en-NG", {
    maximumFractionDigits: 2,
  })}`;
}

function scheduledDate(startDate: Date, index: number, frequency: string) {
  const date = new Date(startDate);
  if (frequency === "DAILY") {
    date.setDate(date.getDate() + index);
  } else if (frequency === "WEEKLY") {
    date.setDate(date.getDate() + index * 7);
  } else {
    const day = date.getDate();
    date.setDate(1);
    date.setMonth(date.getMonth() + index);
    const lastDayOfMonth = new Date(
      date.getFullYear(),
      date.getMonth() + 1,
      0,
    ).getDate();
    date.setDate(Math.min(day, lastDayOfMonth));
  }
  return date;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function buildSchedule(
  plan: CustomerInstallment,
  now = new Date(),
): ScheduledInstallment[] {
  const preview = plan.repaymentPreview;
  const count = Math.max(
    1,
    Math.min(120, Math.floor(preview?.numberOfInstallments ?? 1)),
  );
  const total = numericAmount(plan.totalAmount);
  const downPayment = Math.min(total, numericAmount(plan.downPaymentAmount));
  const financedAmount = Math.max(0, total - downPayment);
  const suggested = numericAmount(preview?.suggestedInstallmentAmount);
  const startDateValue = preview?.startDate ?? plan.createdAt;
  const startDate = new Date(startDateValue);
  const safeStartDate = Number.isNaN(startDate.getTime())
    ? new Date(plan.createdAt)
    : startDate;
  const payments = [...plan.payments]
    .sort(
      (a, b) =>
        new Date(a.paidAt).getTime() - new Date(b.paidAt).getTime() ||
        a.id.localeCompare(b.id),
    )
    .filter((payment) => !(payment.method === "SYSTEM" && payment.source === "AUTO"));
  const scheduledPaid = Math.max(
    0,
    numericAmount(plan.amountPaid) - downPayment,
  );
  let paidRemaining = scheduledPaid;
  let paymentIndex = 0;
  let paymentRemaining = numericAmount(payments[0]?.amount);
  const today = startOfDay(now);
  let amountRemaining = financedAmount;

  return Array.from({ length: count }, (_, index) => {
    const amount =
      index === count - 1
        ? Math.max(0, amountRemaining)
        : Math.min(
            amountRemaining,
            suggested > 0 ? suggested : financedAmount / count,
          );
    amountRemaining = Math.max(0, amountRemaining - amount);

    const paidAmount = Math.min(amount, paidRemaining);
    paidRemaining = Math.max(0, paidRemaining - paidAmount);
    let amountToDate = paidAmount;
    let recordedAt: string | null = null;
    while (amountToDate > 0 && paymentIndex < payments.length) {
      if (paymentRemaining <= 0) {
        paymentIndex += 1;
        paymentRemaining = numericAmount(payments[paymentIndex]?.amount);
        continue;
      }
      recordedAt = payments[paymentIndex].paidAt;
      const applied = Math.min(amountToDate, paymentRemaining);
      amountToDate -= applied;
      paymentRemaining -= applied;
    }

    const dueDate = scheduledDate(
      safeStartDate,
      index,
      preview?.repaymentFrequency ?? "MONTHLY",
    );
    const dayDifference = Math.ceil((startOfDay(dueDate) - today) / 86_400_000);
    const isPaid = amount <= 0 || paidAmount >= amount - 0.01;

    return {
      number: index + 1,
      count,
      amount,
      paidAmount,
      dueDate,
      recordedAt,
      status: isPaid
        ? "PAID"
        : dayDifference < 0
          ? "OVERDUE"
          : dayDifference <= 7
            ? "DUE_SOON"
            : "UPCOMING",
    };
  });
}

export function planDisplayStatus(
  plan: CustomerInstallment,
  schedule = buildSchedule(plan),
): PlanDisplayStatus {
  if (plan.status === "COMPLETED" || numericAmount(plan.balance) <= 0) {
    return "COMPLETED";
  }
  if (
    plan.status === "DEFAULTED" ||
    schedule.some((item) => item.status === "OVERDUE")
  ) {
    return "OVERDUE";
  }
  return "IN_PROGRESS";
}

export function nextScheduledPayment(schedule: ScheduledInstallment[]) {
  return schedule.find((item) => item.status !== "PAID") ?? null;
}

export function dueAmount(item: ScheduledInstallment) {
  return Math.max(0, item.amount - item.paidAmount);
}
