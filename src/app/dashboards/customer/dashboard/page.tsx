"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Layers,
  Landmark,
  Wallet,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useNotifier } from "@/components/ui/ToastNotification";
import { apiFetch } from "@/lib/api-client";
import { formatDate, formatMoney, formatTime } from "@/lib/formatters";
import {
  installmentDetailPathByRole,
  installmentListPathByRole,
} from "@/lib/role-routes";
import type { SessionUser } from "@/types";

interface Payment {
  id: string;
  amount: string | number;
  paidAt: string;
}

interface Installment {
  id: string;
  createdAt: string;
  totalAmount: string | number;
  amountPaid: string | number;
  balance: string | number;
  status: "ACTIVE" | "COMPLETED" | "DEFAULTED";
  repaymentPreview?: {
    suggestedInstallmentAmount: number;
    estimatedCompletionDate: string;
  } | null;
  product: {
    name: string;
    vendor?: { name: string } | null;
  };
  payments: Payment[];
}

function amount(value: string | number | null | undefined) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function progressPercent(paid: string | number, total: string | number) {
  const totalAmount = amount(total);
  if (totalAmount <= 0) return 0;
  return Math.min(100, Math.max(0, (amount(paid) / totalAmount) * 100));
}

function dateLabel(value?: string) {
  if (!value || Number.isNaN(new Date(value).getTime())) return "-";
  return formatDate(value, { day: "numeric", month: "short", year: "numeric" });
}

function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof Landmark;
}) {
  return (
    <Card className="rounded-xl border-gray-200 p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs leading-4 text-gray-500">{label}</p>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100">
          <Icon className="h-4 w-4 text-gray-700" aria-hidden="true" />
        </span>
      </div>
      <p className="ledger-figure mt-2 truncate text-xl font-bold leading-7 text-gray-900 sm:text-2xl">
        {value}
      </p>
    </Card>
  );
}

function LoadingDashboard() {
  return (
    <div className="space-y-5">
      <Card className="space-y-4 rounded-xl p-5">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-3 w-56" />
        <Skeleton className="h-2 w-full" />
      </Card>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Card key={index} className="rounded-xl p-5">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="mt-4 h-7 w-32" />
          </Card>
        ))}
      </div>
      <Card className="space-y-4 rounded-xl p-5">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-24 w-full" />
      </Card>
    </div>
  );
}

function CustomerView({ session }: { session: SessionUser }) {
  const [installments, setInstallments] = useState<Installment[] | null>(null);
  const [hasError, setHasError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const { presentError } = useNotifier();

  useEffect(() => {
    setHasError(false);
    apiFetch<Installment[]>("/api/installments")
      .then(setInstallments)
      .catch((error) => {
        setHasError(true);
        presentError(error, "Could not load your dashboard");
      });
  }, [presentError, retryCount]);

  const summary = useMemo(() => {
    const list = installments ?? [];
    return {
      activePlans: list.filter(
        (installment) =>
          installment.status === "ACTIVE" && amount(installment.balance) > 0,
      ).length,
      totalPaid: list.reduce(
        (sum, installment) => sum + amount(installment.amountPaid),
        0,
      ),
      outstanding: list.reduce(
        (sum, installment) => sum + amount(installment.balance),
        0,
      ),
      payments: list
        .flatMap((installment) =>
          (installment.payments ?? []).map((payment) => ({
            ...payment,
            productName: installment.product.name,
          })),
        )
        .sort(
          (a, b) =>
            new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime(),
        )
        .slice(0, 4),
    };
  }, [installments]);

  if (!installments && !hasError) return <LoadingDashboard />;

  if (!installments && hasError) {
    return (
      <Card className="rounded-xl border-gray-200 p-6">
        <p className="text-sm text-gray-700">
          We couldn&apos;t load your purchases and payments.
        </p>
        <button
          type="button"
          onClick={() => setRetryCount((count) => count + 1)}
          className="mt-3 text-sm font-medium text-green-700 hover:text-green-800"
        >
          Try again
        </button>
      </Card>
    );
  }

  const plans = installments ?? [];
  const featuredPlan =
    plans.find(
      (installment) =>
        installment.status === "ACTIVE" && amount(installment.balance) > 0,
    ) ?? null;
  const listPath = installmentListPathByRole(session.role);
  const featuredProgress = featuredPlan
    ? progressPercent(featuredPlan.amountPaid, featuredPlan.totalAmount)
    : 0;

  return (
    <div className="space-y-5">
      <Card className="rounded-xl border-gray-200 p-5 shadow-sm sm:p-6">
        {featuredPlan ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <span className="rounded-full bg-green-100 px-3 py-1 text-[11px] font-semibold text-green-800">
                Active plan
              </span>
              {featuredPlan.repaymentPreview?.estimatedCompletionDate && (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-gray-50 px-2.5 py-1.5 text-[11px] text-gray-700">
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  Est. completion{" "}
                  {dateLabel(
                    featuredPlan.repaymentPreview.estimatedCompletionDate,
                  )}
                </span>
              )}
            </div>
            <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs text-gray-500">
                  {featuredPlan.repaymentPreview
                    ? "Scheduled installment"
                    : "Outstanding balance"}
                </p>
                <p className="ledger-figure mt-1 text-[28px] font-bold leading-9 text-gray-900">
                  {formatMoney(
                    featuredPlan.repaymentPreview?.suggestedInstallmentAmount ??
                      featuredPlan.balance,
                  )}
                </p>
                <p className="mt-1 truncate text-sm font-semibold text-gray-900">
                  {featuredPlan.product.name}
                </p>
                {featuredPlan.product.vendor?.name && (
                  <p className="mt-0.5 truncate text-xs text-gray-500">
                    Vendor: {featuredPlan.product.vendor.name}
                  </p>
                )}
              </div>
              <Link
                href={installmentDetailPathByRole(session.role, featuredPlan.id)}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-green-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-green-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2"
              >
                View installment plan
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-4">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500">
                <span>
                  {formatMoney(featuredPlan.amountPaid)} paid of{" "}
                  {formatMoney(featuredPlan.totalAmount)}
                </span>
                <span>
                  {amount(featuredPlan.totalAmount) > 0
                    ? `${Math.round(featuredProgress)}% paid`
                    : "-"}
                </span>
              </div>
              <div
                className="h-2 overflow-hidden rounded-full bg-gray-200"
                role="progressbar"
                aria-label={`${featuredPlan.product.name} payment progress`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(featuredProgress)}
              >
                <div
                  className="h-full rounded-full bg-green-700"
                  style={{
                    width: `${featuredProgress}%`,
                  }}
                />
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium text-green-700">
                Your installment plan
              </p>
              <h2 className="mt-1 text-lg font-semibold text-gray-900">
                No active plans
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Your current purchases and payment progress will appear here.
              </p>
            </div>
            <Link
              href={listPath}
              className="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-green-700 hover:text-green-800"
            >
              View my installments
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Outstanding"
          value={formatMoney(summary.outstanding)}
          icon={Landmark}
        />
        <StatCard
          label="Total Paid"
          value={formatMoney(summary.totalPaid)}
          icon={Wallet}
        />
        <StatCard
          label="Active Plans"
          value={String(summary.activePlans)}
          icon={Layers}
        />
      </div>

      <section aria-labelledby="purchases-heading">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2
              id="purchases-heading"
              className="text-sm font-semibold text-gray-900"
            >
              Your purchases
            </h2>
            <p className="mt-0.5 text-xs text-gray-500">
              Track your purchases and payment progress
            </p>
          </div>
          {plans.length > 0 && (
            <Link
              href={listPath}
              className="shrink-0 text-xs font-medium text-green-800 hover:text-green-900"
            >
              View all purchases <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
        {plans.length > 0 ? (
          <div className="flex snap-x gap-3 overflow-x-auto pb-2">
            {plans.map((plan) => {
              const total = amount(plan.totalAmount);
              const paid = amount(plan.amountPaid);
              const outstanding = amount(plan.balance);
              const progress = progressPercent(paid, total);

              return (
                <Card
                  key={plan.id}
                  className="w-[85vw] min-w-[280px] max-w-[420px] shrink-0 snap-start rounded-xl border-gray-200 p-4 shadow-sm sm:w-[48%] sm:max-w-none"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-gray-900">
                        {plan.product.name}
                      </h3>
                      {plan.product.vendor?.name && (
                        <p className="mt-0.5 truncate text-[11px] text-gray-500">
                          Vendor: {plan.product.vendor.name}
                        </p>
                      )}
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                        plan.status === "COMPLETED"
                          ? "bg-green-100 text-green-800"
                          : plan.status === "DEFAULTED"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-green-100 text-green-800"
                      }`}
                    >
                      {plan.status === "COMPLETED"
                        ? "Completed"
                        : plan.status === "DEFAULTED"
                          ? "Defaulted"
                          : "In progress"}
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 border-t border-gray-100 pt-3">
                    <div className="min-w-0">
                      <p className="text-[10px] text-gray-500">Price</p>
                      <p className="ledger-figure mt-1 truncate text-xs font-medium text-gray-900">
                        {formatMoney(total)}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] text-gray-500">Total Paid</p>
                      <p className="ledger-figure mt-1 truncate text-xs font-medium text-green-800">
                        {formatMoney(paid)}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] text-gray-500">Outstanding</p>
                      <p className="ledger-figure mt-1 truncate text-xs font-medium text-gray-900">
                        {formatMoney(outstanding)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3">
                    <div className="mb-1 flex justify-between text-[10px] text-gray-500">
                      <span>
                        Paid {formatMoney(paid)} of {formatMoney(total)}
                      </span>
                      <span>{Math.round(progress)}%</span>
                    </div>
                    <div
                      className="h-1.5 overflow-hidden rounded-full bg-gray-200"
                      role="progressbar"
                      aria-label={`${plan.product.name} payment progress`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(progress)}
                    >
                      <div
                        className="h-full rounded-full bg-green-700"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3 border-t border-gray-100 pt-3 text-[10px] text-gray-500">
                    <span>Started {dateLabel(plan.createdAt)}</span>
                    <Link
                      href={installmentDetailPathByRole(session.role, plan.id)}
                      className="inline-flex shrink-0 items-center gap-1 font-medium text-green-800 hover:text-green-900"
                    >
                      View purchase
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="rounded-xl border-gray-200 p-5 text-sm text-gray-500 shadow-sm">
            No purchases yet.
          </Card>
        )}
      </section>

      <Card className="rounded-xl border-gray-200 p-4 shadow-sm sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">
              Recent Payments
            </h2>
            <p className="mt-0.5 text-xs text-gray-500">Latest payments</p>
          </div>
          <Link
            href={listPath}
            className="shrink-0 rounded-md border border-gray-200 px-3 py-1.5 text-[11px] font-medium text-gray-700 hover:bg-gray-50"
          >
            View More
          </Link>
        </div>
        <div className="mt-3 divide-y divide-gray-100">
          {summary.payments.length > 0 ? (
            summary.payments.map((payment) => (
              <div
                key={payment.id}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-gray-900">
                    Paid for {payment.productName}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[10px] text-gray-500">
                    <CheckCircle2
                      className="h-3 w-3 text-green-700"
                      aria-hidden="true"
                    />
                    {dateLabel(payment.paidAt)}
                    {payment.paidAt &&
                      !Number.isNaN(new Date(payment.paidAt).getTime()) && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{formatTime(payment.paidAt)}</span>
                        </>
                      )}
                  </p>
                </div>
                <span className="ledger-figure shrink-0 text-sm font-bold text-gray-900">
                  {formatMoney(payment.amount)}
                </span>
              </div>
            ))
          ) : (
            <p className="py-4 text-sm text-gray-500">
              No payments recorded yet.
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}

export default function VendorCustomerDashboardPage() {
  return (
    <DashboardShell>
      {(session: SessionUser) => (
        <div className="space-y-4">
          <div>
            <h1 className="text-[28px] font-bold leading-9 text-gray-900">
              Welcome, {session.name}
            </h1>
            <p className="text-sm leading-5 text-gray-500">
              Here&apos;s an overview of your purchases and payments.
            </p>
          </div>
          <CustomerView session={session} />
        </div>
      )}
    </DashboardShell>
  );
}
