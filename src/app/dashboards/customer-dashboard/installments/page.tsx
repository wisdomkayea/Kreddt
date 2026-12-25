"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  CircleAlert,
  Clock3,
  Layers3,
  Search,
  WalletCards,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { apiFetch } from "@/lib/api-client";
import type { CustomerInstallment } from "../payment/types";
import {
  buildSchedule,
  dueAmount,
  formatNaira,
  nextScheduledPayment,
  numericAmount,
  planDisplayStatus,
  type PlanDisplayStatus,
  type ScheduledInstallment,
} from "./utils";

type StatusFilter = "ALL" | PlanDisplayStatus;

const STATUS_LABEL: Record<PlanDisplayStatus, string> = {
  IN_PROGRESS: "In progress",
  OVERDUE: "Overdue",
  COMPLETED: "Completed",
};

const STATUS_STYLE: Record<PlanDisplayStatus, string> = {
  IN_PROGRESS: "bg-green-50 text-green-700",
  OVERDUE: "bg-red-50 text-red-700",
  COMPLETED: "bg-gray-100 text-gray-600",
};

function dateLabel(value: Date | string | null | undefined) {
  if (!value) return "-";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function dateKey(value: Date) {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
}

function Stat({
  label,
  value,
  icon: Icon,
  tone = "amber",
}: {
  label: string;
  value: string;
  icon: typeof Layers3;
  tone?: "amber" | "green" | "red";
}) {
  const iconTone = {
    amber: "bg-amber-100 text-amber-700",
    green: "bg-green-100 text-green-700",
    red: "bg-red-100 text-red-700",
  }[tone];

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-gray-500">{label}</p>
        <span className={`flex h-8 w-8 items-center justify-center rounded-full ${iconTone}`}>
          <Icon size={16} />
        </span>
      </div>
      <p className="ledger-figure mt-2 text-xl font-bold text-gray-900">{value}</p>
    </div>
  );
}

function PlanCard({ plan }: { plan: CustomerInstallment }) {
  const schedule = buildSchedule(plan);
  const status = planDisplayStatus(plan, schedule);
  const total = numericAmount(plan.totalAmount);
  const paid = numericAmount(plan.amountPaid);
  const progress = total > 0 ? Math.min(100, (paid / total) * 100) : 0;
  const next = nextScheduledPayment(schedule);
  const nextDue = next ? dueAmount(next) : 0;
  const overdue = next?.status === "OVERDUE";

  return (
    <article className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        {plan.product.imageUrl ? (
          <Image
            src={plan.product.imageUrl}
            alt=""
            width={48}
            height={48}
            unoptimized
            className="h-12 w-12 shrink-0 rounded-full border border-gray-100 object-cover"
          />
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500">
            <Layers3 size={20} />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-gray-900">
                {plan.product.name}
              </h2>
              <p className="mt-0.5 truncate text-xs text-gray-500">
                {plan.product.vendor.name}
                {plan.product.kind === "PACKAGE" ? " · Package" : ""}
              </p>
            </div>
            <span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold ${STATUS_STYLE[status]}`}>
              {STATUS_LABEL[status]}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-gray-50 px-3 py-2.5 text-xs">
        <div>
          <p className="text-gray-500">Total</p>
          <p className="ledger-figure mt-1 font-semibold text-gray-900">{formatNaira(total)}</p>
        </div>
        <div>
          <p className="text-gray-500">Paid</p>
          <p className="ledger-figure mt-1 font-semibold text-green-700">{formatNaira(paid)}</p>
        </div>
        <div>
          <p className="text-gray-500">Remaining</p>
          <p className={`ledger-figure mt-1 font-semibold ${overdue ? "text-red-600" : "text-gray-900"}`}>
            {formatNaira(plan.balance)}
          </p>
        </div>
      </div>

      <div className="mt-3">
        <div className="mb-1.5 flex items-center justify-between text-[10px] text-gray-500">
          <span>Payment progress</span>
          <span>{Math.round(progress)}% paid</span>
        </div>
        <div
          className="h-1.5 overflow-hidden rounded-full bg-gray-200"
          role="progressbar"
          aria-label={`${plan.product.name} payment progress`}
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className={`h-full rounded-full ${overdue ? "bg-red-600" : "bg-green-700"}`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className={`mt-3 flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-xs ${overdue ? "bg-red-50 text-red-700" : "bg-green-50/70 text-gray-600"}`}>
        <span className="inline-flex min-w-0 items-center gap-1.5">
          {overdue ? <CircleAlert size={13} /> : <CalendarDays size={13} />}
          {next
            ? `${overdue ? "Overdue" : "Next due"} · ${dateLabel(next.dueDate)}`
            : "All installments paid"}
        </span>
        <span className="ledger-figure shrink-0 font-semibold">
          {next ? formatNaira(nextDue) : "—"}
        </span>
      </div>

      <Link
        href={`/dashboards/customer-dashboard/installments/${plan.id}`}
        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#fff4eb] px-3 py-2 text-xs font-semibold text-gray-800 transition-colors hover:bg-[#ffe8d7]"
      >
        View details <ArrowRight size={14} />
      </Link>
    </article>
  );
}

function CustomerContent() {
  const [installments, setInstallments] = useState<CustomerInstallment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const [tablePage, setTablePage] = useState(0);

  const loadInstallments = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      setInstallments(await apiFetch<CustomerInstallment[]>("/api/installments"));
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Could not load your installments.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInstallments();
  }, [loadInstallments]);

  const plans = useMemo(
    () =>
      installments.map((plan) => ({
        plan,
        schedule: buildSchedule(plan),
        status: planDisplayStatus(plan),
      })),
    [installments],
  );

  const metrics = useMemo(() => {
    const today = new Date();
    const todayKey = dateKey(today);
    const weekEnd = todayKey + 7 * 86_400_000;
    const unpaidSchedules = plans.flatMap(({ plan, schedule }) =>
      schedule
        .filter((entry) => entry.status !== "PAID")
        .map((entry) => ({
          entry,
          plan,
          amount: dueAmount(entry),
        })),
    );
    return {
      activePlans: plans.filter(
        ({ plan }) => plan.status !== "COMPLETED" && numericAmount(plan.balance) > 0,
      ).length,
      dueThisWeek: unpaidSchedules
        .filter(({ entry }) => {
          const due = dateKey(entry.dueDate);
          return due >= todayKey && due <= weekEnd;
        })
        .reduce((sum, item) => sum + item.amount, 0),
      overdueAmount: unpaidSchedules
        .filter(({ entry }) => entry.status === "OVERDUE")
        .reduce((sum, item) => sum + item.amount, 0),
      remainingInstallments: unpaidSchedules.length,
    };
  }, [plans]);

  const counts = useMemo(() => {
    const result: Record<StatusFilter, number> = {
      ALL: plans.length,
      IN_PROGRESS: 0,
      OVERDUE: 0,
      COMPLETED: 0,
    };
    for (const item of plans) result[item.status] += 1;
    return result;
  }, [plans]);

  const filteredPlans = useMemo(() => {
    const query = search.trim().toLowerCase();
    return plans.filter(({ plan, status }) => {
      const matchesStatus = filter === "ALL" || status === filter;
      const matchesSearch =
        !query ||
        plan.product.name.toLowerCase().includes(query) ||
        plan.product.vendor.name.toLowerCase().includes(query);
      return matchesStatus && matchesSearch;
    });
  }, [filter, plans, search]);

  const upcoming = useMemo(
    () =>
      plans
        .map(({ plan, schedule }) => ({
          plan,
          next: nextScheduledPayment(schedule),
        }))
        .filter(
          (item): item is { plan: CustomerInstallment; next: ScheduledInstallment } =>
            item.next !== null,
        )
        .sort((a, b) => a.next.dueDate.getTime() - b.next.dueDate.getTime()),
    [plans],
  );

  const rowsPerPage = 5;
  const pageCount = Math.max(1, Math.ceil(upcoming.length / rowsPerPage));
  const pageRows = upcoming.slice(
    tablePage * rowsPerPage,
    (tablePage + 1) * rowsPerPage,
  );
  const firstActivePlan = [...installments]
    .filter((plan) => numericAmount(plan.balance) > 0)
    .sort((a, b) => {
      const aNext = nextScheduledPayment(buildSchedule(a))?.dueDate.getTime() ?? Infinity;
      const bNext = nextScheduledPayment(buildSchedule(b))?.dueDate.getTime() ?? Infinity;
      return aNext - bNext;
    })[0];

  if (loading) {
    return (
      <div className="space-y-5" aria-label="Loading installments">
        <div className="h-8 w-48 animate-pulse rounded bg-gray-200" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-24 animate-pulse rounded-xl bg-white" />
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-56 animate-pulse rounded-xl bg-white" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h1 className="text-[28px] font-bold leading-9 text-gray-900">
            My Installments
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Track your payment plans and stay on top of upcoming payments.
          </p>
        </div>
        {firstActivePlan ? (
          <Link
            href={`/dashboards/customer-dashboard/installments/${firstActivePlan.id}`}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700"
          >
            <WalletCards size={16} /> Make Payment
          </Link>
        ) : (
          <button
            type="button"
            disabled
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white opacity-50"
          >
            <WalletCards size={16} /> Make Payment
          </button>
        )}
      </header>

      {loadError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{loadError}</span>
          <button type="button" onClick={() => void loadInstallments()} className="font-semibold underline">
            Try again
          </button>
        </div>
      )}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Installment summary">
        <Stat label="Active Plans" value={String(metrics.activePlans)} icon={Layers3} />
        <Stat label="Due This Week" value={formatNaira(metrics.dueThisWeek)} icon={CalendarDays} />
        <Stat label="Overdue" value={formatNaira(metrics.overdueAmount)} icon={CircleAlert} tone="red" />
        <Stat label="Installments Remaining" value={String(metrics.remainingInstallments)} icon={Clock3} tone="green" />
      </section>

      <section>
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-gray-900">All Installment Plans</h2>
            <p className="mt-0.5 text-xs text-gray-500">
              Review your payment progress, due dates, and remaining balances.
            </p>
          </div>
          <label className="relative block w-full sm:max-w-xs">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search products or vendors"
              className="h-9 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-green-600"
            />
          </label>
        </div>

        <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label="Filter installment plans">
          {(["ALL", "IN_PROGRESS", "OVERDUE", "COMPLETED"] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={filter === value}
              onClick={() => setFilter(value)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === value
                  ? "border-green-200 bg-green-50 text-green-800"
                  : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
              }`}
            >
              {value === "ALL" ? "All" : STATUS_LABEL[value]} ({counts[value]})
            </button>
          ))}
        </div>

        {filteredPlans.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {filteredPlans.map(({ plan }) => (
              <PlanCard key={plan.id} plan={plan} />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white px-5 py-10 text-center">
            <Layers3 className="mx-auto text-gray-400" size={24} />
            <p className="mt-3 text-sm font-semibold text-gray-800">
              {installments.length ? "No plans match your filters" : "No installment plans yet"}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {installments.length
                ? "Try another status or search term."
                : "Your active purchase plans will appear here."}
            </p>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-4 py-3">
          <h2 className="text-base font-semibold text-gray-900">Upcoming Payments</h2>
          <p className="mt-0.5 text-xs text-gray-500">Your next scheduled payment for each plan.</p>
        </div>
        {pageRows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Due Date</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {pageRows.map(({ plan, next }) => (
                  <tr key={plan.id} className="text-gray-700">
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-gray-900">{plan.product.name}</p>
                      <p className="mt-0.5 text-[10px] text-gray-500">{plan.product.vendor.name}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      Installment {next.number} of {next.count}
                    </td>
                    <td className="ledger-figure px-4 py-3.5 font-medium">
                      {formatNaira(dueAmount(next))}
                    </td>
                    <td className="px-4 py-3.5">{dateLabel(next.dueDate)}</td>
                    <td className="px-4 py-3.5">
                      <span className={`rounded-full px-2 py-1 text-[10px] font-medium ${
                        next.status === "OVERDUE"
                          ? "bg-red-50 text-red-700"
                          : next.status === "DUE_SOON"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-green-50 text-green-700"
                      }`}>
                        {next.status === "OVERDUE"
                          ? "Overdue"
                          : next.status === "DUE_SOON"
                            ? "Due soon"
                            : "Upcoming"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/dashboards/customer-dashboard/installments/${plan.id}`}
                        className="font-semibold text-green-700 hover:text-green-800"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="px-4 py-8 text-center text-sm text-gray-500">
            No upcoming payments.
          </p>
        )}
        <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3 text-xs text-gray-500">
          <span>
            {upcoming.length ? `Page ${tablePage + 1} of ${pageCount}` : "Page 0 of 0"}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={tablePage === 0}
              onClick={() => setTablePage((page) => Math.max(0, page - 1))}
              className="rounded-md border border-gray-200 px-3 py-1.5 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={tablePage + 1 >= pageCount}
              onClick={() => setTablePage((page) => Math.min(pageCount - 1, page + 1))}
              className="rounded-md border border-gray-200 px-3 py-1.5 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function VendorCustomerInstallmentsPage() {
  return <DashboardShell>{() => <CustomerContent />}</DashboardShell>;
}
