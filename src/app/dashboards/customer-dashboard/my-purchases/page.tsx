"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  Package,
  Search,
  ShoppingBag,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useNotifier } from "@/components/ui/ToastNotification";
import { apiFetch } from "@/lib/api-client";
import { formatDate, formatMoney } from "@/lib/formatters";
import type { CustomerPurchase } from "./types";

const PURCHASES_PER_PAGE = 6;

type PaymentFilter = "ALL" | "ONGOING" | "PAID" | "DEFAULTED";
type DeliveryFilter = "ALL" | "PICKUP" | "DELIVERY" | "NOT_SET";
type SortOrder = "NEWEST" | "OLDEST" | "AMOUNT" | "STATUS";

function amount(value: string | number | null | undefined) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatPurchaseDate(value: string) {
  if (!value || Number.isNaN(new Date(value).getTime())) return "-";
  return formatDate(value, { day: "numeric", month: "short", year: "numeric" });
}

function paymentLabel(purchase: CustomerPurchase) {
  if (purchase.status === "DEFAULTED") return "Defaulted";
  if (purchase.status === "COMPLETED" || amount(purchase.balance) <= 0) {
    return "Fully paid";
  }
  return "Ongoing";
}

function paymentTone(purchase: CustomerPurchase) {
  if (purchase.status === "DEFAULTED") return "bg-amber-100 text-amber-800";
  if (paymentLabel(purchase) === "Fully paid") {
    return "bg-green-100 text-green-800";
  }
  return "bg-blue-100 text-blue-800";
}

function deliveryLabel(method: CustomerPurchase["deliveryMethod"]) {
  if (method === "PICKUP") return "Pickup";
  if (method === "DELIVERY") return "Delivery";
  return "Not set";
}

function LoadingPurchases() {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Card key={index} className="rounded-xl p-5">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="mt-4 h-7 w-16" />
          </Card>
        ))}
      </div>
      <Card className="space-y-4 rounded-xl p-5">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </Card>
    </div>
  );
}

function PurchasesContent() {
  const [purchases, setPurchases] = useState<CustomerPurchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [query, setQuery] = useState("");
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("ALL");
  const [deliveryFilter, setDeliveryFilter] = useState<DeliveryFilter>("ALL");
  const [sortOrder, setSortOrder] = useState<SortOrder>("NEWEST");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const { presentError } = useNotifier();

  const loadPurchases = useCallback(() => {
    setLoading(true);
    setHasError(false);
    apiFetch<CustomerPurchase[]>("/api/installments")
      .then(setPurchases)
      .catch((error) => {
        setHasError(true);
        presentError(error, "Could not load your purchases");
      })
      .finally(() => setLoading(false));
  }, [presentError]);

  useEffect(() => {
    loadPurchases();
  }, [loadPurchases]);

  useEffect(() => {
    setPage(1);
  }, [query, paymentFilter, deliveryFilter, sortOrder]);

  const visiblePurchases = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return purchases
      .filter((purchase) => {
        const matchesSearch =
          !search ||
          purchase.product.name.toLocaleLowerCase().includes(search) ||
          purchase.product.vendor.name.toLocaleLowerCase().includes(search) ||
          (purchase.product.sourcePackage?.items ?? []).some((item) =>
            item.product.name.toLocaleLowerCase().includes(search),
          );
        const label = paymentLabel(purchase);
        const matchesPayment =
          paymentFilter === "ALL" ||
          (paymentFilter === "ONGOING" && label === "Ongoing") ||
          (paymentFilter === "PAID" && label === "Fully paid") ||
          (paymentFilter === "DEFAULTED" && label === "Defaulted");
        const matchesDelivery =
          deliveryFilter === "ALL" ||
          (deliveryFilter === "NOT_SET" && !purchase.deliveryMethod) ||
          purchase.deliveryMethod === deliveryFilter;
        return matchesSearch && matchesPayment && matchesDelivery;
      })
      .sort((a, b) => {
        if (sortOrder === "OLDEST") {
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        }
        if (sortOrder === "AMOUNT") {
          return amount(b.totalAmount) - amount(a.totalAmount);
        }
        if (sortOrder === "STATUS") {
          return paymentLabel(a).localeCompare(paymentLabel(b));
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [deliveryFilter, paymentFilter, purchases, query, sortOrder]);

  const totalPages = Math.max(
    1,
    Math.ceil(visiblePurchases.length / PURCHASES_PER_PAGE),
  );
  const currentPurchases = visiblePurchases.slice(
    (page - 1) * PURCHASES_PER_PAGE,
    page * PURCHASES_PER_PAGE,
  );
  const summary = useMemo(
    () => ({
      total: purchases.length,
      paid: purchases.filter(
        (purchase) => paymentLabel(purchase) === "Fully paid",
      ).length,
      outstanding: purchases.filter(
        (purchase) => amount(purchase.balance) > 0,
      ).length,
    }),
    [purchases],
  );

  const hasActiveFilters =
    paymentFilter !== "ALL" || deliveryFilter !== "ALL";

  if (loading) return <LoadingPurchases />;

  if (hasError) {
    return (
      <Card className="rounded-xl border-gray-200 p-6">
        <p className="text-sm text-gray-700">
          We couldn&apos;t load your purchases.
        </p>
        <button
          type="button"
          onClick={loadPurchases}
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
          label="Total Purchases"
          value={String(summary.total)}
          icon={ShoppingBag}
        />
        <SummaryCard
          label="Fully Paid"
          value={String(summary.paid)}
          icon={Package}
        />
        <SummaryCard
          label="Purchases with Balance"
          value={String(summary.outstanding)}
          icon={Filter}
        />
      </div>

      <Card className="rounded-xl border-gray-200 shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-gray-900">
              Purchase List
            </h2>
            <span className="rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-green-800">
              {visiblePurchases.length}
            </span>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="relative min-w-0 sm:w-64">
              <span className="sr-only">Search by item, package, or vendor</span>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search item or vendor"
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
              Filters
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
                aria-label="Sort purchases"
              >
                <option value="NEWEST">Date</option>
                <option value="OLDEST">Oldest</option>
                <option value="AMOUNT">Amount</option>
                <option value="STATUS">Status</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2 h-3.5 w-3.5"
                aria-hidden="true"
              />
            </label>
          </div>
        </div>

        {filtersOpen && (
          <div className="grid gap-3 border-b border-gray-100 bg-gray-50 p-4 sm:grid-cols-3">
            <label className="text-xs font-medium text-gray-600">
              Payment status
              <select
                value={paymentFilter}
                onChange={(event) =>
                  setPaymentFilter(event.target.value as PaymentFilter)
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-green-600"
              >
                <option value="ALL">All statuses</option>
                <option value="ONGOING">Ongoing</option>
                <option value="PAID">Fully paid</option>
                <option value="DEFAULTED">Defaulted</option>
              </select>
            </label>
            <label className="text-xs font-medium text-gray-600">
              Delivery method
              <select
                value={deliveryFilter}
                onChange={(event) =>
                  setDeliveryFilter(event.target.value as DeliveryFilter)
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-green-600"
              >
                <option value="ALL">All methods</option>
                <option value="DELIVERY">Delivery</option>
                <option value="PICKUP">Pickup</option>
                <option value="NOT_SET">Not set</option>
              </select>
            </label>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => {
                  setPaymentFilter("ALL");
                  setDeliveryFilter("ALL");
                }}
                disabled={!hasActiveFilters}
                className="h-10 rounded-lg px-3 text-xs font-medium text-green-800 hover:bg-green-50 disabled:cursor-not-allowed disabled:text-gray-400"
              >
                Clear filters
              </button>
            </div>
          </div>
        )}

        {currentPurchases.length > 0 ? (
          <div className="overflow-x-auto">
            <div
              role="table"
              aria-label="Your purchases"
              className="min-w-[900px]"
            >
              <div
                role="row"
                className="grid grid-cols-[minmax(190px,1.4fr)_minmax(110px,1fr)_minmax(110px,.9fr)_minmax(110px,.9fr)_minmax(110px,.9fr)_minmax(100px,.8fr)_minmax(110px,.9fr)] border-b border-gray-200 bg-gray-50 px-4 py-3 text-[11px] font-medium text-gray-500 sm:px-5"
              >
                {[
                  "Items",
                  "Vendor",
                  "Date",
                  "Amount",
                  "Outstanding",
                  "Fulfillment",
                  "Payment Status",
                ].map((heading) => (
                  <span key={heading} role="columnheader">
                    {heading}
                  </span>
                ))}
              </div>
              {currentPurchases.map((purchase) => {
                const isPackage =
                  purchase.product.kind === "PACKAGE" ||
                  purchase.product.sourcePackage !== null;
                const packageItemCount =
                  purchase.product.sourcePackage?.items.length ?? 0;

                return (
                  <Link
                    key={purchase.id}
                    href={`/dashboards/customer-dashboard/my-purchases/${purchase.id}`}
                    role="row"
                    aria-label={`View ${purchase.product.name} purchase`}
                    className="grid grid-cols-[minmax(190px,1.4fr)_minmax(110px,1fr)_minmax(110px,.9fr)_minmax(110px,.9fr)_minmax(110px,.9fr)_minmax(100px,.8fr)_minmax(110px,.9fr)] items-center border-b border-gray-100 px-4 py-3.5 text-xs text-gray-700 transition hover:bg-green-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-green-600 sm:px-5"
                  >
                    <span
                      role="cell"
                      className="flex min-w-0 items-center gap-2.5 pr-3"
                    >
                      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100">
                        {purchase.product.imageUrl ? (
                          <Image
                            src={purchase.product.imageUrl}
                            alt=""
                            fill
                            sizes="36px"
                            unoptimized
                            className="object-cover"
                          />
                        ) : (
                          <ShoppingBag
                            className="h-4 w-4 text-gray-400"
                            aria-hidden="true"
                          />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-gray-900">
                          {purchase.product.name}
                        </span>
                        <span className="mt-0.5 block text-[10px] text-gray-500">
                          {isPackage
                            ? `${packageItemCount} ${
                                packageItemCount === 1 ? "item" : "items"
                              }`
                            : "Product"}
                        </span>
                      </span>
                    </span>
                    <span role="cell" className="truncate pr-3">
                      {purchase.product.vendor.name || "-"}
                    </span>
                    <span role="cell">{formatPurchaseDate(purchase.createdAt)}</span>
                    <span role="cell" className="ledger-figure whitespace-nowrap">
                      {formatMoney(purchase.totalAmount)}
                    </span>
                    <span role="cell" className="ledger-figure whitespace-nowrap">
                      {formatMoney(purchase.balance)}
                    </span>
                    <span role="cell">
                      <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[10px] font-medium text-gray-700">
                        {deliveryLabel(purchase.deliveryMethod)}
                      </span>
                    </span>
                    <span role="cell">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${paymentTone(
                          purchase,
                        )}`}
                      >
                        {paymentLabel(purchase)}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="px-5 py-12 text-center">
            <ShoppingBag className="mx-auto h-8 w-8 text-gray-300" />
            <h3 className="mt-3 text-sm font-semibold text-gray-900">
              {purchases.length === 0
                ? "No purchases yet"
                : "No purchases match your filters"}
            </h3>
            <p className="mt-1 text-xs text-gray-500">
              {purchases.length === 0
                ? "Your purchases will appear here once an installment plan is set up."
                : "Try changing your search or filters."}
            </p>
          </div>
        )}

        {visiblePurchases.length > 0 && (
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

function SummaryCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof ShoppingBag;
}) {
  return (
    <Card className="rounded-xl border-gray-200 p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs leading-4 text-gray-600">{label}</p>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100">
          <Icon className="h-4 w-4 text-gray-700" aria-hidden="true" />
        </span>
      </div>
      <p className="ledger-figure mt-2 text-2xl font-bold leading-7 text-gray-900">
        {value}
      </p>
    </Card>
  );
}

export default function CustomerPurchasesPage() {
  return (
    <DashboardShell>
      {() => (
        <div className="space-y-5">
          <div>
            <h1 className="text-[28px] font-bold leading-9 text-gray-900">
              My Purchases
            </h1>
            <p className="mt-1 text-sm leading-5 text-gray-500">
              View your purchases, track payment progress, and check delivery
              details.
            </p>
          </div>
          <PurchasesContent />
        </div>
      )}
    </DashboardShell>
  );
}
