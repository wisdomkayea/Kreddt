"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Package,
  Truck,
  UserRound,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useNotifier } from "@/components/ui/ToastNotification";
import { apiFetch } from "@/lib/api-client";
import { formatDate, formatMoney, formatTime } from "@/lib/formatters";
import type { CustomerPurchase } from "../types";

function amount(value: string | number | null | undefined) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function dateLabel(value?: string | null) {
  if (!value || Number.isNaN(new Date(value).getTime())) return "-";
  return formatDate(value, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function dateTimeLabel(value?: string | null) {
  if (!value || Number.isNaN(new Date(value).getTime())) return "-";
  return `${dateLabel(value)}, ${formatTime(value)}`;
}

function releaseCondition(purchase: CustomerPurchase) {
  switch (purchase.deliveryReleaseType) {
    case "AFTER_INSTALLMENT_COUNT":
      return `Eligible for release after ${
        purchase.deliveryReleaseInstallment ?? "-"
      } installments.`;
    case "AFTER_PERCENTAGE":
      return `Eligible for release after ${
        purchase.deliveryReleasePercentage ?? "-"
      }% of the purchase price has been paid.`;
    case "AFTER_MONTHS":
      return `Eligible for release after ${
        purchase.deliveryReleaseMonths ?? "-"
      } months and the required repayment progress.`;
    default:
      return "Eligible for release after all installments have been paid.";
  }
}

function PurchaseStatus({ purchase }: { purchase: CustomerPurchase }) {
  const fullyPaid =
    purchase.status === "COMPLETED" || amount(purchase.balance) <= 0;
  const label =
    purchase.status === "DEFAULTED"
      ? "Defaulted"
      : fullyPaid
        ? "Fully paid"
        : "Ongoing";
  const className =
    purchase.status === "DEFAULTED"
      ? "bg-amber-100 text-amber-800"
      : fullyPaid
        ? "bg-green-100 text-green-800"
        : "bg-blue-100 text-blue-800";

  return (
    <span
      className={`rounded-full px-3 py-1 text-[11px] font-semibold ${className}`}
    >
      {label}
    </span>
  );
}

function PurchaseDetailContent({ purchaseId }: { purchaseId: string }) {
  const [purchase, setPurchase] = useState<CustomerPurchase | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const { presentError } = useNotifier();

  const loadPurchase = useCallback(() => {
    setLoading(true);
    setHasError(false);
    apiFetch<CustomerPurchase[]>("/api/installments")
      .then((purchases) => {
        setPurchase(purchases.find((item) => item.id === purchaseId) ?? null);
      })
      .catch((error) => {
        setHasError(true);
        presentError(error, "Could not load purchase details");
      })
      .finally(() => setLoading(false));
  }, [presentError, purchaseId]);

  useEffect(() => {
    loadPurchase();
  }, [loadPurchase]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-7 w-48" />
        <Card className="flex flex-col gap-4 rounded-xl p-5 sm:flex-row">
          <Skeleton className="h-32 w-full rounded-lg sm:w-40" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        </Card>
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Card key={index} className="rounded-xl p-5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="mt-4 h-7 w-32" />
            </Card>
          ))}
        </div>
        <Card className="space-y-3 rounded-xl p-5">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-3 w-full" />
        </Card>
      </div>
    );
  }

  if (hasError || !purchase) {
    return (
      <Card className="rounded-xl border-gray-200 p-6">
        <p className="text-sm text-gray-700">
          {hasError
            ? "We couldn't load this purchase."
            : "This purchase could not be found."}
        </p>
        {hasError && (
          <button
            type="button"
            onClick={loadPurchase}
            className="mt-3 text-sm font-medium text-green-700 hover:text-green-800"
          >
            Try again
          </button>
        )}
        <Link
          href="/dashboards/customer-dashboard/my-purchases"
          className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-green-700 hover:text-green-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to purchases
        </Link>
      </Card>
    );
  }

  const isPackage =
    purchase.product.kind === "PACKAGE" ||
    purchase.product.sourcePackage !== null;
  const packageDetails = purchase.product.sourcePackage;
  const paid = amount(purchase.amountPaid);
  const total = amount(purchase.totalAmount);
  const progress =
    total > 0 ? Math.min(100, Math.max(0, (paid / total) * 100)) : 0;
  const fulfillmentMethod =
    purchase.deliveryMethod === "PICKUP"
      ? "Customer pickup"
      : purchase.deliveryMethod === "DELIVERY"
        ? "Delivery"
        : "Not provided";
  const activity = [
    ...purchase.payments.map((payment) => ({
      id: payment.id,
      date: payment.paidAt,
      title: `Payment recorded — ${formatMoney(payment.amount)}`,
      description: payment.reference
        ? `Payment reference: ${payment.reference}`
        : "Payment received and recorded toward this purchase.",
      icon: "payment" as const,
    })),
    ...(purchase.policyAcceptedAt
      ? [
          {
            id: "policy-accepted",
            date: purchase.policyAcceptedAt,
            title: "Purchase agreement accepted",
            description:
              "The purchase agreement was accepted for this purchase.",
            icon: "agreement" as const,
          },
        ]
      : []),
    {
      id: "purchase-created",
      date: purchase.createdAt,
      title: "Purchase plan created",
      description: "The installment purchase was set up.",
      icon: "purchase" as const,
    },
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="space-y-4">
      <div>
        <Link
          href="/dashboards/customer-dashboard/my-purchases"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-500 hover:text-green-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          My Purchases
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] text-green-700">
              {isPackage ? "Package" : "Product"}
              {purchase.product.vendor?.name
                ? ` · ${purchase.product.vendor.name}`
                : ""}
            </p>
            <h1 className="mt-0.5 text-2xl font-semibold leading-8 text-gray-900">
              {purchase.product.name}
            </h1>
            <p className="mt-0.5 text-xs text-gray-500">
              Purchase ID: <span className="font-mono">{purchase.id}</span>
            </p>
          </div>
          <PurchaseStatus purchase={purchase} />
        </div>
      </div>

      <Card className="rounded-xl border-gray-200 p-4 shadow-sm sm:p-5">
        <div className="grid gap-4 sm:grid-cols-[145px_minmax(0,1fr)]">
          <div className="relative min-h-40 overflow-hidden rounded-lg bg-gray-100 sm:min-h-32">
            {purchase.product.imageUrl ? (
              <Image
                src={purchase.product.imageUrl}
                alt={purchase.product.name}
                fill
                sizes="(max-width: 640px) 100vw, 145px"
                unoptimized
                className="object-cover"
              />
            ) : (
              <div className="flex h-full min-h-40 items-center justify-center sm:min-h-32">
                {isPackage ? (
                  <Package className="h-9 w-9 text-gray-300" />
                ) : (
                  <Truck className="h-9 w-9 text-gray-300" />
                )}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-gray-900">
              {purchase.product.name}
            </h2>
            <p className="mt-1 whitespace-pre-line text-xs leading-5 text-gray-600">
              {purchase.product.description ||
                "Product description is not available."}
            </p>
            <div className="mt-3 grid gap-3 border-t border-gray-100 pt-3 sm:grid-cols-3">
              {isPackage ? (
                <>
                  <InfoField
                    label="Number of products"
                    value={String(packageDetails?.items.length ?? 0)}
                  />
                  <InfoField
                    label="Package price"
                    value={formatMoney(
                      packageDetails?.finalTotal ?? purchase.product.price,
                    )}
                  />
                  <InfoField
                    label="Purchase date"
                    value={dateLabel(purchase.createdAt)}
                  />
                </>
              ) : (
                <>
                  <InfoField
                    label="Purchase price"
                    value={formatMoney(purchase.product.price)}
                  />
                  <InfoField
                    label="Purchase date"
                    value={dateLabel(purchase.createdAt)}
                  />
                  <InfoField label="Vendor" value={purchase.product.vendor.name} />
                </>
              )}
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Total Amount" value={formatMoney(total)} />
        <SummaryCard label="Total Paid" value={formatMoney(paid)} />
        <SummaryCard
          label="Outstanding"
          value={formatMoney(purchase.balance)}
        />
      </div>

      <Card className="rounded-xl border-gray-200 p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-gray-900">
              {isPackage
                ? `${purchase.product.name} Progress`
                : "Payment Progress"}
            </h2>
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-600">
              {total > 0 ? `${progress.toFixed(1)}% settled` : "Progress unavailable"}
            </span>
          </div>
          <p className="ledger-figure text-xs font-semibold text-green-800">
            {formatMoney(paid)} / {formatMoney(total)}
          </p>
        </div>
        <div
          className="mt-3 h-2 overflow-hidden rounded-full bg-gray-200"
          role="progressbar"
          aria-label="Purchase payment progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
        >
          <div
            className="h-full rounded-full bg-green-700"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-2 flex flex-wrap justify-between gap-2 text-[10px] text-gray-500">
          <span>
            Started{" "}
            {dateLabel(purchase.repaymentPreview?.startDate ?? purchase.createdAt)}
          </span>
          <span>
            Estimated completion{" "}
            {dateLabel(purchase.repaymentPreview?.estimatedCompletionDate)}
          </span>
        </div>
      </Card>

      {isPackage && (
        <Card className="rounded-xl border-gray-200 p-4 shadow-sm sm:p-5">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-green-700" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-gray-900">
              Items in this package
            </h2>
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] text-gray-600">
              {packageDetails?.items.length ?? 0} items
            </span>
          </div>
          {packageDetails && packageDetails.items.length > 0 ? (
            <div className="mt-3 divide-y divide-gray-100">
              {packageDetails.items.map(({ id, product }) => (
                <div
                  key={id}
                  className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md bg-gray-100">
                    {product.imageUrl ? (
                      <Image
                        src={product.imageUrl}
                        alt=""
                        fill
                        sizes="40px"
                        unoptimized
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Package
                          className="h-4 w-4 text-gray-400"
                          aria-hidden="true"
                        />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-gray-900">
                      {product.name}
                    </p>
                    {product.description && (
                      <p className="mt-0.5 truncate text-[10px] text-gray-500">
                        {product.description}
                      </p>
                    )}
                  </div>
                  <span className="ledger-figure shrink-0 text-xs font-medium text-gray-800">
                    {formatMoney(product.price)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-xs text-gray-500">
              Package contents are not available.
            </p>
          )}
        </Card>
      )}

      <Card className="rounded-xl border-gray-200 p-4 shadow-sm sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-green-700" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-gray-900">
              Delivery Information
            </h2>
          </div>
          <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[10px] font-medium text-gray-700">
            {fulfillmentMethod}
          </span>
        </div>
        <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-[11px] leading-5 text-amber-900">
          Delivery condition: {releaseCondition(purchase)}
        </p>
        <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2">
          <DetailField
            icon={UserRound}
            label={purchase.recipientIsProxy ? "Recipient details" : "Recipient"}
            value={
              purchase.recipientIsProxy
                ? purchase.recipientName || "Not provided"
                : "Customer"
          }
            secondary={
              purchase.recipientIsProxy
                ? purchase.recipientPhone || undefined
                : undefined
            }
          />
          <DetailField
            icon={Truck}
            label={
              purchase.deliveryMethod === "PICKUP"
                ? "Pickup address"
                : "Delivery address"
            }
            value={
              purchase.deliveryMethod === "PICKUP"
                ? purchase.pickupLocation || "Not provided"
                : purchase.deliveryAddress || "Not provided"
            }
          />
          <DetailField
            icon={CalendarDays}
            label="Expected delivery date"
            value={dateLabel(purchase.expectedDeliveryDate)}
          />
          <DetailField
            icon={Clock3}
            label="Delivery fee"
            value={formatMoney(purchase.deliveryFee)}
          />
        </div>
        {purchase.deliveryInstructions && (
          <p className="mt-4 border-t border-gray-100 pt-3 text-xs leading-5 text-gray-600">
            <span className="font-medium text-gray-800">Instructions: </span>
            {purchase.deliveryInstructions}
          </p>
        )}
      </Card>

      <Card className="rounded-xl border-gray-200 p-4 shadow-sm sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-gray-900">
            Purchase Agreement
          </h2>
          <span
            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
              purchase.policyAcceptedAt
                ? "bg-green-100 text-green-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            {purchase.policyAcceptedAt ? "Accepted" : "Not accepted"}
          </span>
        </div>
        <div className="mt-3 grid gap-3 rounded-md bg-gray-50 p-3 text-xs sm:grid-cols-2">
          <InfoField
            label="Agreement"
            value={purchase.policyTemplateName || "No agreement template"}
          />
          <InfoField
            label="Date of consent"
            value={dateTimeLabel(purchase.policyAcceptedAt)}
          />
          {purchase.policyAppliedAt && (
            <InfoField
              label="Agreement applied"
              value={dateTimeLabel(purchase.policyAppliedAt)}
            />
          )}
        </div>
        {purchase.policyTemplateContent && (
          <details className="mt-3">
            <summary className="cursor-pointer text-xs font-medium text-green-800 hover:text-green-900">
              View agreement terms
            </summary>
            <p className="mt-2 whitespace-pre-wrap rounded-md border border-gray-100 p-3 text-xs leading-5 text-gray-600">
              {purchase.policyTemplateContent}
            </p>
          </details>
        )}
      </Card>

      <Card
        id="purchase-activity"
        className="rounded-xl border-gray-200 p-4 shadow-sm sm:p-5"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">
              Purchase Activity
            </h2>
            <p className="mt-0.5 text-xs text-gray-500">
              Payments and agreement updates
            </p>
          </div>
          <Link
            href={`/dashboards/customer-dashboard/installments/${purchase.id}`}
            className="shrink-0 text-[11px] font-medium text-green-800 hover:text-green-900"
          >
            View full payment history <span aria-hidden="true">→</span>
          </Link>
        </div>
        {activity.length > 0 ? (
          <ol className="mt-4 space-y-0">
            {activity.map((event, index) => (
              <li
                key={event.id}
                className="relative flex gap-3 pb-5 last:pb-0"
              >
                {index < activity.length - 1 && (
                  <span
                    className="absolute left-[5px] top-3 h-full w-px bg-gray-200"
                    aria-hidden="true"
                  />
                )}
                <span
                  className={`relative mt-1 h-3 w-3 shrink-0 rounded-full border-2 border-white ${
                    event.icon === "agreement"
                      ? "bg-amber-400"
                      : "bg-green-700"
                  }`}
                  aria-hidden="true"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-gray-900">
                      {event.title}
                    </p>
                    <p className="mt-0.5 text-[10px] leading-4 text-gray-500">
                      {event.description}
                    </p>
                  </div>
                  <p className="shrink-0 text-[10px] text-gray-500">
                    {dateTimeLabel(event.date)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-4 text-xs text-gray-500">
            No activity has been recorded yet.
          </p>
        )}
      </Card>
    </div>
  );
}

function InfoField({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] text-gray-500">{label}</p>
      <p className="mt-0.5 break-words text-xs font-medium text-gray-900">
        {value}
      </p>
    </div>
  );
}

function DetailField({
  icon: Icon,
  label,
  value,
  secondary,
}: {
  icon: typeof Truck;
  label: string;
  value: string;
  secondary?: string;
}) {
  return (
    <div className="flex min-w-0 items-start gap-2">
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-500" />
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-wide text-gray-500">
          {label}
        </p>
        <p className="mt-0.5 break-words text-xs font-medium text-gray-900">
          {value}
        </p>
        {secondary && (
          <p className="mt-0.5 text-[10px] text-gray-500">{secondary}</p>
        )}
      </div>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <Card className="rounded-xl border-gray-200 p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-gray-600">{label}</p>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100">
          <CheckCircle2 className="h-4 w-4 text-gray-700" aria-hidden="true" />
        </span>
      </div>
      <p className="ledger-figure mt-2 truncate text-2xl font-bold leading-7 text-gray-900">
        {value}
      </p>
    </Card>
  );
}

export default function CustomerPurchaseDetailPage() {
  const params = useParams<{ id: string }>();

  return (
    <DashboardShell>
      {() => <PurchaseDetailContent purchaseId={params.id} />}
    </DashboardShell>
  );
}
