"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  Search,
  Wallet,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useNotifier } from "@/components/ui/ToastNotification";
import { apiFetch } from "@/lib/api-client";
import { formatDate, formatMoney } from "@/lib/formatters";
import type {
  CustomerInstallment,
  CustomerPaymentIssue,
  PaymentIssueStatus,
} from "./types";

const PAYMENTS_PER_PAGE = 6;

type MethodFilter = "ALL" | "CASH" | "TRANSFER" | "SYSTEM" | "WALLET";
type StatusFilter = "ALL" | "RECORDED" | PaymentIssueStatus;
type DateFilter = "ALL" | "THIS_MONTH";
type SortOrder = "NEWEST" | "OLDEST" | "AMOUNT";

interface PaymentRow {
  id: string;
  amount: number;
  paidAt: string;
  method: "CASH" | "TRANSFER" | "SYSTEM" | "WALLET";
  reference: string | null;
  installment: CustomerInstallment;
}

function amount(value: string | number | null | undefined) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function dateLabel(value: string) {
  if (!value || Number.isNaN(new Date(value).getTime())) return "-";
  return formatDate(value, { day: "numeric", month: "short", year: "numeric" });
}

function monthInLagos(value: string) {
  if (!value || Number.isNaN(new Date(value).getTime())) return "";
  const parts = new Intl.DateTimeFormat("en", {
    month: "2-digit",
    year: "numeric",
    timeZone: "Africa/Lagos",
  }).formatToParts(new Date(value));
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  return year && month ? `${year}-${month}` : "";
}

function methodLabel(method: PaymentRow["method"]) {
  if (method === "WALLET") return "Kreddt Wallet";
  if (method === "TRANSFER") return "Bank Transfer";
  if (method === "SYSTEM") return "Automatic";
  return "Cash";
}

function referenceLabel(payment: PaymentRow) {
  const reference = payment.reference?.trim();
  if (reference) return reference;
  return `KRD-${payment.id
    .replace(/[^0-9a-z]/gi, "")
    .slice(-8)
    .toUpperCase()
    .padStart(8, "0")}`;
}

function statusLabel(
  status?: PaymentIssueStatus,
  issueStatusUnavailable = false,
) {
  if (issueStatusUnavailable) return "Status unavailable";
  if (status === "SUBMITTED") return "Issue submitted";
  if (status === "UNDER_REVIEW") return "Under review";
  if (status === "RESOLVED") return "Issue resolved";
  if (status === "DECLINED") return "Issue declined";
  return "Recorded";
}

function statusTone(
  status?: PaymentIssueStatus,
  issueStatusUnavailable = false,
) {
  if (issueStatusUnavailable) return "bg-gray-100 text-gray-700";
  if (status === "SUBMITTED" || status === "UNDER_REVIEW") {
    return "bg-amber-100 text-amber-800";
  }
  if (status === "RESOLVED") return "bg-green-100 text-green-800";
  if (status === "DECLINED") return "bg-red-100 text-red-800";
  return "bg-blue-100 text-blue-800";
}

function SummaryCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof Wallet;
}) {
  return (
    <Card className="rounded-xl border-gray-200 p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs leading-4 text-gray-600">{label}</p>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100">
          <Icon className="h-4 w-4 text-gray-700" aria-hidden="true" />
        </span>
      </div>
      <p className="ledger-figure mt-2 truncate text-2xl font-bold leading-7 text-gray-900">
        {value}
      </p>
    </Card>
  );
}

function PaymentSkeleton() {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Card key={index} className="rounded-xl p-5">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="mt-4 h-7 w-32" />
          </Card>
        ))}
      </div>
      <Card className="space-y-4 rounded-xl p-5">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </Card>
    </div>
  );
}

function PaymentsContent() {
  const [installments, setInstallments] = useState<CustomerInstallment[]>([]);
  const [issues, setIssues] = useState<CustomerPaymentIssue[]>([]);
  const [issueStatusUnavailable, setIssueStatusUnavailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [query, setQuery] = useState("");
  const [method, setMethod] = useState<MethodFilter>("ALL");
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [dateFilter, setDateFilter] = useState<DateFilter>("ALL");
  const [sortOrder, setSortOrder] = useState<SortOrder>("NEWEST");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const { presentError } = useNotifier();

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setHasError(false);
    try {
      const customerInstallments =
        await apiFetch<CustomerInstallment[]>("/api/installments");
      setInstallments(customerInstallments);

      try {
        setIssues(
          await apiFetch<CustomerPaymentIssue[]>("/api/payment-issues"),
        );
        setIssueStatusUnavailable(false);
      } catch (error) {
        setIssues([]);
        setIssueStatusUnavailable(true);
        presentError(error, "Payment issue statuses could not be loaded");
      }
    } catch (error) {
      setHasError(true);
      presentError(error, "Could not load your payments");
    } finally {
      setLoading(false);
    }
  }, [presentError]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  useEffect(() => {
    setPage(1);
  }, [query, method, status, dateFilter, sortOrder]);

  const rows = useMemo<PaymentRow[]>(() => {
    const flattened = installments.flatMap((installment) =>
      installment.payments.map((payment) => ({
        id: payment.id,
        amount: amount(payment.amount),
        paidAt: payment.paidAt,
        method: payment.method,
        reference: payment.reference,
        installment,
      })),
    );
    return flattened.sort(
      (a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime(),
    );
  }, [installments]);

  const issueByPayment = useMemo(() => {
    const map = new Map<string, CustomerPaymentIssue>();
    for (const issue of issues) {
      const existing = map.get(issue.paymentId);
      if (!existing || new Date(issue.createdAt) > new Date(existing.createdAt)) {
        map.set(issue.paymentId, issue);
      }
    }
    return map;
  }, [issues]);

  const nowMonth = monthInLagos(new Date().toISOString());
  const thisMonthTotal = rows
    .filter((payment) => monthInLagos(payment.paidAt) === nowMonth)
    .reduce((sum, payment) => sum + payment.amount, 0);
  const totalPaid = rows.reduce((sum, payment) => sum + payment.amount, 0);

  const filteredRows = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return rows
      .filter((payment) => {
        const issue = issueByPayment.get(payment.id);
        const matchesSearch =
          !search ||
          payment.installment.product.name.toLocaleLowerCase().includes(search) ||
          payment.installment.product.vendor.name
            .toLocaleLowerCase()
            .includes(search) ||
          referenceLabel(payment).toLocaleLowerCase().includes(search);
        const matchesMethod = method === "ALL" || payment.method === method;
        const matchesStatus =
          status === "ALL" ||
          (status === "RECORDED" && !issue && !issueStatusUnavailable) ||
          issue?.status === status;
        const matchesDate =
          dateFilter === "ALL" || monthInLagos(payment.paidAt) === nowMonth;
        return (
          matchesSearch && matchesMethod && matchesStatus && matchesDate
        );
      })
      .sort((a, b) => {
        if (sortOrder === "OLDEST") {
          return new Date(a.paidAt).getTime() - new Date(b.paidAt).getTime();
        }
        if (sortOrder === "AMOUNT") return b.amount - a.amount;
        return new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime();
      });
  }, [
    dateFilter,
    issueByPayment,
    issueStatusUnavailable,
    method,
    nowMonth,
    query,
    rows,
    sortOrder,
    status,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRows.length / PAYMENTS_PER_PAGE),
  );
  const currentRows = filteredRows.slice(
    (page - 1) * PAYMENTS_PER_PAGE,
    page * PAYMENTS_PER_PAGE,
  );
  const hasActiveFilters =
    method !== "ALL" || status !== "ALL" || dateFilter !== "ALL";

  if (loading) return <PaymentSkeleton />;

  if (hasError) {
    return (
      <Card className="rounded-xl border-gray-200 p-6">
        <p className="text-sm text-gray-700">
          We couldn&apos;t load your payments.
        </p>
        <button
          type="button"
          onClick={loadPayments}
          className="mt-3 text-sm font-medium text-green-700 hover:text-green-800"
        >
          Try again
        </button>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Total Paid"
          value={formatMoney(totalPaid)}
          icon={Wallet}
        />
        <SummaryCard
          label="Payments This Month"
          value={formatMoney(thisMonthTotal)}
          icon={Wallet}
        />
        <SummaryCard
          label="Total Transactions"
          value={String(rows.length)}
          icon={Filter}
        />
      </div>

      <Card className="rounded-xl border-gray-200 shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-gray-900">
              Payment History
            </h2>
            <span className="rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-green-800">
              {filteredRows.length}
            </span>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="relative min-w-0 sm:w-64">
              <span className="sr-only">
                Search by reference, purchase, or vendor
              </span>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search reference, item, or vendor"
                className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 pl-9 pr-3 text-xs text-gray-800 outline-none placeholder:text-gray-400 focus:border-green-600 focus:ring-2 focus:ring-green-100"
              />
            </label>
            <button
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg border px-3 text-xs font-medium ${
                hasActiveFilters
                  ? "border-green-300 bg-green-50 text-green-800"
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              All Payments
              <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <label className="relative flex h-10 items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 text-xs text-gray-700">
              <span className="shrink-0">Sort by:</span>
              <select
                value={sortOrder}
                onChange={(event) =>
                  setSortOrder(event.target.value as SortOrder)
                }
                className="min-w-0 appearance-none bg-transparent pr-4 font-medium outline-none"
                aria-label="Sort payments"
              >
                <option value="NEWEST">Date</option>
                <option value="OLDEST">Oldest</option>
                <option value="AMOUNT">Amount</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2 h-3.5 w-3.5"
                aria-hidden="true"
              />
            </label>
          </div>
        </div>

        {filtersOpen && (
          <div className="grid gap-3 border-b border-gray-100 bg-gray-50 p-4 sm:grid-cols-4">
            <SelectFilter
              label="Payment method"
              value={method}
              onChange={(value) => setMethod(value as MethodFilter)}
              options={[
                ["ALL", "All methods"],
                ["TRANSFER", "Bank Transfer"],
                ["CASH", "Cash"],
                ["SYSTEM", "Automatic"],
                ["WALLET", "Kreddt Wallet"],
              ]}
            />
            <SelectFilter
              label="Status"
              value={status}
              onChange={(value) => setStatus(value as StatusFilter)}
              options={[
                ["ALL", "All statuses"],
                ["RECORDED", "Recorded"],
                ["SUBMITTED", "Issue submitted"],
                ["UNDER_REVIEW", "Under review"],
                ["RESOLVED", "Issue resolved"],
                ["DECLINED", "Issue declined"],
              ]}
            />
            <SelectFilter
              label="Date"
              value={dateFilter}
              onChange={(value) => setDateFilter(value as DateFilter)}
              options={[
                ["ALL", "All time"],
                ["THIS_MONTH", "This month"],
              ]}
            />
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => {
                  setMethod("ALL");
                  setStatus("ALL");
                  setDateFilter("ALL");
                }}
                disabled={!hasActiveFilters}
                className="h-10 rounded-lg px-3 text-xs font-medium text-green-800 hover:bg-green-50 disabled:cursor-not-allowed disabled:text-gray-400"
              >
                Clear filters
              </button>
            </div>
          </div>
        )}

        {currentRows.length > 0 ? (
          <div className="overflow-x-auto">
            <div
              role="table"
              aria-label="Payment history"
              className="min-w-[900px]"
            >
              <div
                role="row"
                className="grid grid-cols-[minmax(120px,1fr)_minmax(230px,1.8fr)_minmax(110px,1fr)_minmax(120px,1fr)_minmax(120px,1fr)_minmax(120px,1fr)] border-b border-gray-200 bg-gray-50 px-4 py-3 text-[11px] font-medium text-gray-500 sm:px-5"
              >
                {[
                  "Reference",
                  "Purchase",
                  "Date",
                  "Method",
                  "Purchase Balance",
                  "Status",
                ].map((heading) => (
                  <span key={heading} role="columnheader">
                    {heading}
                  </span>
                ))}
              </div>
              {currentRows.map((payment) => {
                const issue = issueByPayment.get(payment.id);
                const isPackage =
                  payment.installment.product.kind === "PACKAGE" ||
                  payment.installment.product.sourcePackage !== null;

                return (
                  <Link
                    key={payment.id}
                    href={`/dashboards/customer-dashboard/payment/${payment.id}`}
                    role="row"
                    aria-label={`View payment ${referenceLabel(payment)} for ${payment.installment.product.name}`}
                    className="grid grid-cols-[minmax(120px,1fr)_minmax(230px,1.8fr)_minmax(110px,1fr)_minmax(120px,1fr)_minmax(120px,1fr)_minmax(120px,1fr)] items-center border-b border-gray-100 px-4 py-3.5 text-xs text-gray-700 transition hover:bg-green-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-green-600 sm:px-5"
                  >
                    <span
                      role="cell"
                      className="truncate pr-3 font-medium text-gray-900"
                    >
                      {referenceLabel(payment)}
                    </span>
                    <span
                      role="cell"
                      className="flex min-w-0 items-center gap-2.5 pr-3"
                    >
                      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100">
                        {payment.installment.product.imageUrl ? (
                          <Image
                            src={payment.installment.product.imageUrl}
                            alt=""
                            fill
                            sizes="36px"
                            unoptimized
                            className="object-cover"
                          />
                        ) : (
                          <Wallet className="h-4 w-4 text-gray-400" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-gray-900">
                          {payment.installment.product.name}
                        </span>
                        <span className="mt-0.5 block truncate text-[10px] text-gray-500">
                          {isPackage
                            ? `${
                                payment.installment.product.sourcePackage?.items
                                  .length ?? 0
                              } items`
                            : payment.installment.product.vendor.name}
                        </span>
                      </span>
                    </span>
                    <span role="cell">{dateLabel(payment.paidAt)}</span>
                    <span role="cell">{methodLabel(payment.method)}</span>
                    <span role="cell" className="ledger-figure whitespace-nowrap">
                      {formatMoney(payment.installment.balance)}
                    </span>
                    <span role="cell">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${statusTone(
                          issue?.status,
                          issueStatusUnavailable,
                        )}`}
                      >
                        {statusLabel(issue?.status, issueStatusUnavailable)}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="px-5 py-12 text-center">
            <Wallet className="mx-auto h-8 w-8 text-gray-300" />
            <h3 className="mt-3 text-sm font-semibold text-gray-900">
              {rows.length === 0
                ? "No payments recorded yet"
                : "No payments match your filters"}
            </h3>
            <p className="mt-1 text-xs text-gray-500">
              {rows.length === 0
                ? "Payments made toward your purchases will appear here."
                : "Try changing your search or filters."}
            </p>
          </div>
        )}

        {filteredRows.length > 0 && (
          <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-3 text-xs text-gray-600 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <span>
              Page <strong className="font-medium text-gray-900">{page}</strong>{" "}
              of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page === 1}
                className="inline-flex h-9 items-center gap-1 rounded-md border border-gray-200 px-3 font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Previous
              </button>
              <button
                type="button"
                onClick={() =>
                  setPage((current) => Math.min(totalPages, current + 1))
                }
                disabled={page === totalPages}
                className="inline-flex h-9 items-center gap-1 rounded-md border border-gray-200 px-3 font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

function SelectFilter({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<[string, string]>;
}) {
  return (
    <label className="text-xs font-medium text-gray-600">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-green-600"
      >
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function CustomerPaymentsPage() {
  return (
    <DashboardShell>
      {() => (
        <div className="space-y-5">
          <div>
            <h1 className="text-[28px] font-bold leading-9 text-gray-900">
              Payments
            </h1>
            <p className="mt-1 text-sm leading-5 text-gray-500">
              View your payment history and keep track of payments recorded
              towards your purchases.
            </p>
          </div>
          <PaymentsContent />
        </div>
      )}
    </DashboardShell>
  );
}
