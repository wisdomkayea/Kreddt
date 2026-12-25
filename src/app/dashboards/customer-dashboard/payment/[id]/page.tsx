"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import {
  ArrowDownToLine,
  ArrowLeft,
  Check,
  CheckCircle2,
  CircleAlert,
  Clock3,
  FileText,
  Package,
  Trash2,
  Truck,
  Upload,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useNotifier } from "@/components/ui/ToastNotification";
import { apiFetch } from "@/lib/api-client";
import { formatDate, formatMoney, formatTime } from "@/lib/formatters";
import type {
  CustomerInstallment,
  CustomerPayment,
  CustomerPaymentIssue,
  PaymentIssueReason,
  PaymentIssueStatus,
} from "../types";

type ReportDialog = "closed" | "form" | "success" | "error";

const REASONS: Array<{ value: PaymentIssueReason; label: string }> = [
  { value: "AMOUNT_INCORRECT", label: "The amount recorded is incorrect" },
  { value: "NOT_MY_PAYMENT", label: "I didn't make this payment" },
  { value: "DUPLICATE_PAYMENT", label: "This payment was recorded twice" },
  { value: "WRONG_PURCHASE", label: "This payment was applied to the wrong purchase" },
  {
    value: "DATE_OR_METHOD_INCORRECT",
    label: "The payment date or method is incorrect",
  },
  { value: "OTHER", label: "Other (specify)" },
];

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_FILE_TYPES = ["image/png", "image/jpeg", "image/gif", "application/pdf"];

function amount(value: string | number | null | undefined) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function dateLabel(value?: string | null) {
  if (!value || Number.isNaN(new Date(value).getTime())) return "-";
  return formatDate(value, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function dateTimeLabel(value?: string | null) {
  if (!value || Number.isNaN(new Date(value).getTime())) return "-";
  return `${dateLabel(value)} · ${formatTime(value)}`;
}

function referenceLabel(payment: CustomerPayment) {
  const reference = payment.reference?.trim();
  if (reference) return reference;
  return `KRD-${payment.id
    .replace(/[^0-9a-z]/gi, "")
    .slice(-8)
    .toUpperCase()
    .padStart(8, "0")}`;
}

function methodLabel(method: CustomerPayment["method"]) {
  if (method === "WALLET") return "Kreddt Wallet";
  if (method === "TRANSFER") return "Bank Transfer";
  if (method === "SYSTEM") return "Automatic";
  return "Cash";
}

function sourceLabel(payment: CustomerPayment) {
  if (payment.method === "WALLET") return "Paid from your Kreddt Wallet";
  return payment.source === "AUTO" ? "Automatic payment" : "Recorded by vendor";
}

function issueReasonLabel(reason: PaymentIssueReason) {
  return REASONS.find((item) => item.value === reason)?.label ?? "Other";
}

function issueStatusLabel(status: PaymentIssueStatus) {
  if (status === "SUBMITTED") return "Submitted";
  if (status === "UNDER_REVIEW") return "Under review";
  if (status === "RESOLVED") return "Resolved";
  return "Declined";
}

function issueStatusTone(status: PaymentIssueStatus) {
  if (status === "SUBMITTED" || status === "UNDER_REVIEW") {
    return "bg-amber-100 text-amber-800";
  }
  if (status === "RESOLVED") return "bg-green-100 text-green-800";
  return "bg-red-100 text-red-800";
}

function DetailSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-7 w-56" />
      <Card className="space-y-4 rounded-xl p-5">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-72" />
        <Skeleton className="h-2 w-full" />
      </Card>
      <Card className="space-y-4 rounded-xl p-5">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-12 w-full" />
      </Card>
    </div>
  );
}

function PaymentDetail({ paymentId }: { paymentId: string }) {
  const [installments, setInstallments] = useState<CustomerInstallment[]>([]);
  const [issues, setIssues] = useState<CustomerPaymentIssue[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [issueLoadFailed, setIssueLoadFailed] = useState(false);
  const [dialog, setDialog] = useState<ReportDialog>("closed");
  const [reason, setReason] = useState<PaymentIssueReason | "">("");
  const [details, setDetails] = useState("");
  const [attachment, setAttachment] = useState<{
    name: string;
    dataUrl: string;
    size: number;
  } | null>(null);
  const [attachmentProgress, setAttachmentProgress] = useState(0);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { presentError, success } = useNotifier();

  const loadPayment = useCallback(async () => {
    setLoading(true);
    setHasError(false);
    try {
      setInstallments(
        await apiFetch<CustomerInstallment[]>("/api/installments"),
      );
    } catch (error) {
      setHasError(true);
      presentError(error, "Could not load payment details");
    } finally {
      setLoading(false);
    }

    try {
      setIssues(await apiFetch<CustomerPaymentIssue[]>("/api/payment-issues"));
      setIssueLoadFailed(false);
    } catch (error) {
      setIssues([]);
      setIssueLoadFailed(true);
      presentError(error, "Payment issue statuses could not be loaded");
    }
  }, [presentError]);

  useEffect(() => {
    loadPayment();
  }, [loadPayment]);

  const foundPayment = useMemo(() => {
    for (const installment of installments) {
      const payment = installment.payments.find(
        (entry) => entry.id === paymentId,
      );
      if (payment) return { installment, payment };
    }
    return null;
  }, [installments, paymentId]);

  const paymentIssues = issues
    .filter((issue) => issue.paymentId === paymentId)
    .sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  const currentIssue = paymentIssues[0] ?? null;
  const issueIsOpen =
    currentIssue?.status === "SUBMITTED" ||
    currentIssue?.status === "UNDER_REVIEW";

  const impact = useMemo(() => {
    if (!foundPayment) {
      return { before: 0, after: 0, transactionNumber: 0, count: 0 };
    }
    const ordered = [...foundPayment.installment.payments].sort(
      (a, b) =>
        new Date(a.paidAt).getTime() - new Date(b.paidAt).getTime() ||
        a.id.localeCompare(b.id),
    );
    const index = ordered.findIndex((entry) => entry.id === paymentId);
    const laterPayments = ordered
      .slice(index + 1)
      .reduce((sum, entry) => sum + amount(entry.amount), 0);
    const before = Math.max(
      0,
      amount(foundPayment.installment.balance) + laterPayments,
    );
    return {
      before,
      after: Math.max(0, before - amount(foundPayment.payment.amount)),
      transactionNumber: index + 1,
      count: ordered.length,
    };
  }, [foundPayment, paymentId]);

  const closeDialog = useCallback(() => {
    if (submitting) return;
    setDialog("closed");
    setAttachmentError(null);
  }, [submitting]);

  useEffect(() => {
    if (dialog === "closed") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeDialog();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeDialog, dialog]);

  function resetReport() {
    setReason("");
    setDetails("");
    setAttachment(null);
    setAttachmentProgress(0);
    setAttachmentError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleAttachmentChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    if (!file) return;
    setAttachmentError(null);
    setAttachment(null);
    setAttachmentProgress(0);

    if (!ACCEPTED_FILE_TYPES.includes(file.type)) {
      setAttachmentError("Choose a PNG, JPG, GIF, or PDF file.");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setAttachmentError("Attachment must be 10 MB or smaller.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onprogress = (progressEvent) => {
      if (progressEvent.lengthComputable) {
        setAttachmentProgress(
          Math.round((progressEvent.loaded / progressEvent.total) * 100),
        );
      }
    };
    reader.onerror = () => {
      setAttachmentError("The attachment could not be read. Please try again.");
      setAttachmentProgress(0);
      event.target.value = "";
    };
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setAttachmentError("The attachment could not be read. Please try again.");
        setAttachmentProgress(0);
        event.target.value = "";
        return;
      }
      setAttachment({
        name: file.name,
        dataUrl: reader.result,
        size: file.size,
      });
      setAttachmentProgress(100);
    };
    reader.readAsDataURL(file);
  }

  async function submitReport() {
    if (!foundPayment || !reason || submitting) return;
    if (reason === "OTHER" && !details.trim()) {
      setAttachmentError("Add details to help explain this issue.");
      return;
    }

    setSubmitting(true);
    setAttachmentError(null);
    try {
      const issue = await apiFetch<CustomerPaymentIssue>(
        "/api/payment-issues",
        {
          method: "POST",
          body: JSON.stringify({
            paymentId,
            reason,
            details: details.trim() || undefined,
            attachmentDataUrl: attachment?.dataUrl,
          }),
        },
      );
      setIssues((current) => [issue, ...current]);
      setDialog("success");
    } catch (error) {
      presentError(error, "Could not submit your payment report");
      setDialog("error");
    } finally {
      setSubmitting(false);
    }
  }

  async function copyPurchaseLink() {
    if (!foundPayment) return;
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/dashboards/customer-dashboard/my-purchases/${foundPayment.installment.id}`,
      );
      success("Purchase link copied.");
    } catch (error) {
      presentError(error, "Could not copy the purchase link");
    }
  }

  if (loading) return <DetailSkeleton />;

  if (hasError || !foundPayment) {
    return (
      <Card className="rounded-xl border-gray-200 p-6">
        <p className="text-sm text-gray-700">
          {hasError
            ? "We couldn't load this payment."
            : "This payment could not be found."}
        </p>
        {hasError && (
          <button
            type="button"
            onClick={loadPayment}
            className="mt-3 text-sm font-medium text-green-700 hover:text-green-800"
          >
            Try again
          </button>
        )}
        <Link
          href="/dashboards/customer-dashboard/payment"
          className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-green-700 hover:text-green-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Payments
        </Link>
      </Card>
    );
  }

  const { installment, payment } = foundPayment;
  const isPackage =
    installment.product.kind === "PACKAGE" ||
    installment.product.sourcePackage !== null;
  const packageDetails = installment.product.sourcePackage;
  const productProgress =
    amount(installment.totalAmount) > 0
      ? Math.min(
          100,
          Math.max(
            0,
            (amount(installment.amountPaid) /
              amount(installment.totalAmount)) *
              100,
          ),
        )
      : 0;
  const scheduleLength = Math.max(
    1,
    Math.min(60, installment.repaymentPreview?.numberOfInstallments ?? 1),
  );
  const nextPaymentAmount =
    installment.repaymentPreview?.suggestedInstallmentAmount ?? 0;

  return (
    <>
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs text-gray-500">
              <Link
                href="/dashboards/customer-dashboard/payment"
                className="hover:text-green-800"
              >
                Payments
              </Link>{" "}
              <span aria-hidden="true">›</span>{" "}
              <span className="text-green-800">Payment Details</span>
            </p>
            <h1 className="mt-2 text-[26px] font-bold leading-9 text-gray-900">
              {installment.product.name} Payment Details
            </h1>
            <p className="mt-0.5 text-sm text-gray-500">
              View this transaction and the purchase it was applied to.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-green-700 px-4 text-xs font-semibold text-white hover:bg-green-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2 print:hidden"
          >
            <ArrowDownToLine className="h-4 w-4" aria-hidden="true" />
            Download Receipt
          </button>
        </div>

        <Link
          href="/dashboards/customer-dashboard/payment"
          className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 hover:text-green-800"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </span>
          Back to Payments
        </Link>

        <Card className="rounded-xl border-gray-200 p-5 shadow-sm sm:p-6">
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_200px]">
            <div className="flex flex-col justify-between gap-6">
              <div>
                <p className="ledger-figure text-[28px] font-bold leading-9 text-gray-900">
                  {formatMoney(payment.amount, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-green-800">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {payment.method === "WALLET"
                    ? "Payment made from your Kreddt Wallet"
                    : `Payment recorded by ${installment.product.vendor.name}`}
                </p>
                <p className="mt-1 text-[11px] text-gray-500">
                  {sourceLabel(payment)}
                </p>
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between gap-3 text-[10px]">
                  <span className="font-medium text-gray-700">
                    Purchase payment progress
                  </span>
                  <span className="font-semibold text-green-800">
                    {formatMoney(installment.amountPaid)} of{" "}
                    {formatMoney(installment.totalAmount)} settled
                  </span>
                </div>
                <div
                  className="grid gap-1"
                  style={{
                    gridTemplateColumns: `repeat(${scheduleLength}, minmax(0, 1fr))`,
                  }}
                  role="progressbar"
                  aria-label="Purchase payment progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(productProgress)}
                >
                  {Array.from({ length: scheduleLength }).map((_, index) => {
                    const segmentEnd = ((index + 1) / scheduleLength) * 100;
                    const segmentStart = (index / scheduleLength) * 100;
                    const fillPercent = Math.min(
                      100,
                      Math.max(
                        0,
                        ((productProgress - segmentStart) /
                          (segmentEnd - segmentStart)) *
                          100,
                      ),
                    );
                    return (
                      <span
                        key={index}
                        className="h-1.5 overflow-hidden rounded-full bg-gray-200"
                      >
                        <span
                          className="block h-full rounded-full bg-green-700"
                          style={{ width: `${fillPercent}%` }}
                        />
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs md:grid-cols-1">
              <InfoField
                label="Payment Reference"
                value={referenceLabel(payment)}
              />
              <InfoField label="Date" value={dateTimeLabel(payment.paidAt)} />
              <InfoField label="Method" value={methodLabel(payment.method)} />
              <InfoField
                label="Transaction"
                value={`${impact.transactionNumber} of ${impact.count} recorded`}
              />
            </div>
          </div>
        </Card>

        {isPackage && (
          <Card className="rounded-xl border-gray-200 p-4 shadow-sm sm:p-5">
            <div className="flex items-start gap-3">
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                {installment.product.imageUrl ? (
                  <Image
                    src={installment.product.imageUrl}
                    alt=""
                    fill
                    sizes="48px"
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <Package className="h-5 w-5 text-gray-400" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-gray-900">
                    {packageDetails?.name ?? installment.product.name}
                  </h2>
                  <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[10px] font-medium text-gray-700">
                    Package · {packageDetails?.items.length ?? 0} items
                  </span>
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  {packageDetails?.description ||
                    installment.product.description ||
                    "Package purchase"}
                </p>
                {packageDetails?.items.length ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {packageDetails.items.map(({ id, product }) => (
                      <span
                        key={id}
                        className="rounded-md border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-[10px] text-gray-700"
                      >
                        {product.name}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </Card>
        )}

        <Card className="rounded-xl border-gray-200 p-4 shadow-sm sm:p-5">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">
              Purchase Balance Impact
            </h2>
            <p className="mt-0.5 text-xs text-gray-500">
              How this recorded payment adjusts your contract obligation.
            </p>
          </div>
          <div className="mt-3 space-y-3 rounded-lg bg-gray-50 p-3 sm:p-4">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="text-gray-700">Balance before payment</span>
              <span className="ledger-figure font-semibold text-gray-900">
                {formatMoney(impact.before)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="flex items-center gap-1.5 font-medium text-green-800">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Payment recorded
              </span>
              <span className="ledger-figure font-semibold text-green-800">
                −{formatMoney(payment.amount)}
              </span>
            </div>
            <div className="border-t border-gray-200 pt-3">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-semibold text-gray-900">
                  Balance after payment
                </span>
                <span className="ledger-figure font-bold text-gray-900">
                  {formatMoney(impact.after)}
                </span>
              </div>
              <p className="mt-0.5 text-[10px] text-gray-500">
                Remaining contract obligation at the time of this transaction.
              </p>
            </div>
          </div>
          {nextPaymentAmount > 0 && amount(installment.balance) > 0 && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-gray-200 px-3 py-2 text-[11px]">
              <span className="text-gray-700">Next scheduled installment</span>
              <span className="rounded-full bg-amber-100 px-2.5 py-1 font-medium text-amber-900">
                {formatMoney(nextPaymentAmount)}
              </span>
            </div>
          )}
        </Card>

        {isPackage && packageDetails && (
          <Card className="rounded-xl border-gray-200 p-4 shadow-sm sm:p-5">
            <h2 className="text-sm font-semibold text-gray-900">
              Package Contents
            </h2>
            <div className="mt-3 divide-y divide-gray-100">
              {packageDetails.items.map(({ id, product }) => (
                <div key={id} className="flex items-center gap-3 py-3 first:pt-0">
                  <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-md bg-gray-100">
                    {product.imageUrl ? (
                      <Image
                        src={product.imageUrl}
                        alt=""
                        fill
                        sizes="36px"
                        unoptimized
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Package className="h-4 w-4 text-gray-400" />
                      </div>
                    )}
                  </div>
                  <p className="min-w-0 flex-1 truncate text-xs font-medium text-gray-900">
                    {product.name}
                  </p>
                  <span className="ledger-figure text-xs text-gray-700">
                    {formatMoney(product.price)}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        )}

        {currentIssue && (
          <Card className="rounded-xl border-gray-200 p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-gray-900">
                Payment issue report
              </h2>
              <span
                className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${issueStatusTone(
                  currentIssue.status,
                )}`}
              >
                {issueStatusLabel(currentIssue.status)}
              </span>
            </div>
            <p className="mt-2 text-xs font-medium text-gray-800">
              {issueReasonLabel(currentIssue.reason)}
            </p>
            {currentIssue.details && (
              <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-gray-600">
                {currentIssue.details}
              </p>
            )}
            <p className="mt-2 text-[10px] text-gray-500">
              Submitted {dateTimeLabel(currentIssue.createdAt)}
            </p>
          </Card>
        )}

        <Card className="rounded-xl border-amber-200 bg-amber-50/30 p-4 shadow-sm sm:p-5">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-amber-100 text-amber-800">
              <CircleAlert className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-gray-900">
                Something wrong with this payment?
              </h2>
              <p className="mt-0.5 text-xs leading-5 text-gray-600">
                If this payment was recorded incorrectly or does not match what
                you paid, let your vendor know so they can review it.
              </p>
              <button
                type="button"
                disabled={Boolean(issueIsOpen)}
                onClick={() => {
                  resetReport();
                  setDialog("form");
                }}
                className="mt-3 inline-flex h-9 items-center gap-2 rounded-md border border-amber-300 bg-white px-3 text-xs font-medium text-amber-900 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                {issueIsOpen ? "Report submitted" : "Report a payment issue"}
              </button>
              {issueLoadFailed && (
                <p className="mt-2 text-[10px] text-amber-900">
                  Report status is temporarily unavailable. The server will
                  prevent duplicate open reports.
                </p>
              )}
              <p className="mt-2 text-[10px] text-gray-500">
                Reporting an issue will not alter your current balance or
                payment status while your vendor reviews it.
              </p>
            </div>
          </div>
        </Card>
      </div>

      {dialog !== "closed" && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-gray-950/40 p-3 sm:p-5 print:hidden"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDialog();
          }}
        >
          {dialog === "form" && (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="report-dialog-title"
              className="my-auto max-h-[calc(100vh-1.5rem)] w-full max-w-[500px] overflow-y-auto rounded-xl bg-white p-4 shadow-2xl sm:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2
                    id="report-dialog-title"
                    className="text-base font-semibold text-gray-900"
                  >
                    Report a payment issue
                  </h2>
                  <p className="mt-1 text-xs leading-5 text-gray-500">
                    Let us know what seems wrong with this payment. Your vendor
                    will review your report.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeDialog}
                  disabled={submitting}
                  className="rounded-full p-1.5 text-gray-500 hover:bg-gray-100"
                  aria-label="Close report dialog"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 rounded-lg bg-gray-50 p-3">
                <p className="text-[9px] font-semibold uppercase tracking-wide text-gray-500">
                  Payment being reported
                </p>
                <p className="ledger-figure mt-1 text-xl font-bold text-gray-900">
                  {formatMoney(payment.amount, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
                <p className="mt-1 text-[10px] text-gray-500">
                  {referenceLabel(payment)} · {dateLabel(payment.paidAt)}
                </p>
                <div className="mt-2 border-t border-gray-200 pt-2">
                  <p className="truncate text-xs font-medium text-gray-900">
                    {installment.product.name}
                  </p>
                  <p className="mt-0.5 truncate text-[10px] text-gray-500">
                    {installment.product.vendor.name}
                  </p>
                </div>
              </div>

              <fieldset className="mt-4">
                <legend className="text-xs font-semibold text-gray-900">
                  What seems to be wrong?
                </legend>
                <p className="mt-0.5 text-[10px] text-gray-500">
                  Select one reason to continue.
                </p>
                <div className="mt-2 space-y-1.5">
                  {REASONS.map((option) => (
                    <label
                      key={option.value}
                      className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-[11px] transition ${
                        reason === option.value
                          ? "border-green-200 bg-green-50 text-gray-900"
                          : "border-gray-200 text-gray-800 hover:bg-gray-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment-issue-reason"
                        value={option.value}
                        checked={reason === option.value}
                        onChange={() => setReason(option.value)}
                        className="h-3.5 w-3.5 accent-green-600"
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="mt-4 block text-xs font-medium text-gray-800">
                Additional details
                <textarea
                  value={details}
                  onChange={(event) => setDetails(event.target.value)}
                  maxLength={2000}
                  rows={3}
                  placeholder="Explain what happened and include any details that can help your vendor investigate."
                  className="mt-1.5 w-full resize-y rounded-lg border border-gray-200 px-3 py-2.5 text-xs leading-5 text-gray-800 outline-none placeholder:text-gray-400 focus:border-green-600 focus:ring-2 focus:ring-green-100"
                />
              </label>

              <div className="mt-3 rounded-lg border border-dashed border-gray-200 p-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/gif,application/pdf"
                  onChange={handleAttachmentChange}
                  className="sr-only"
                  id="payment-issue-attachment"
                  aria-label="Attach supporting document"
                />
                {attachment ? (
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700">
                      <Check className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-medium text-gray-800">
                        {attachment.name}
                      </p>
                      <p className="text-[9px] text-green-700">
                        Attachment ready ·{" "}
                        {(attachment.size / 1024).toFixed(0)} KB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAttachment(null);
                        setAttachmentProgress(0);
                        if (fileInputRef.current) {
                          fileInputRef.current.value = "";
                        }
                      }}
                      className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                      aria-label="Remove attachment"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <label
                    htmlFor="payment-issue-attachment"
                    className="flex cursor-pointer items-center gap-2.5"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-600">
                      {attachmentProgress > 0 ? (
                        <Clock3 className="h-4 w-4" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11px] font-medium text-gray-800">
                        {attachmentProgress > 0
                          ? `Preparing attachment · ${attachmentProgress}%`
                          : "Tap to upload"}
                      </span>
                      <span className="mt-0.5 block text-[9px] text-gray-500">
                        PNG, JPG, GIF, or PDF · 10 MB max
                      </span>
                    </span>
                    <span className="rounded-md border border-green-300 px-2.5 py-1 text-[10px] font-medium text-green-800">
                      Upload
                    </span>
                  </label>
                )}
                {attachmentError && (
                  <p className="mt-2 text-[10px] text-red-700" role="alert">
                    {attachmentError}
                  </p>
                )}
                {!attachment && attachmentProgress > 0 && (
                  <div
                    className="mt-2 h-1 overflow-hidden rounded-full bg-gray-100"
                    role="progressbar"
                    aria-label="Preparing attachment"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={attachmentProgress}
                  >
                    <div
                      className="h-full bg-green-600 transition-all"
                      style={{ width: `${attachmentProgress}%` }}
                    />
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setDialog("closed")}
                  disabled={submitting}
                  className="h-10 flex-1 rounded-lg bg-gray-100 px-4 text-xs font-medium text-gray-700 hover:bg-gray-200 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={submitReport}
                  disabled={
                    !reason ||
                    submitting ||
                    (reason === "OTHER" && !details.trim())
                  }
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-green-700 px-4 text-xs font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting && (
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  )}
                  {submitting ? "Submitting report..." : "Submit report"}
                </button>
              </div>
            </div>
          )}

          {(dialog === "success" || dialog === "error") && (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="report-result-title"
              className="my-auto w-full max-w-[440px] rounded-xl bg-white p-6 text-center shadow-2xl"
            >
              <span
                className={`mx-auto flex h-12 w-12 items-center justify-center rounded-xl ${
                  dialog === "success"
                    ? "bg-green-100 text-green-700"
                    : "bg-red-100 text-red-600"
                }`}
              >
                {dialog === "success" ? (
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                ) : (
                  <XCircle className="h-6 w-6" aria-hidden="true" />
                )}
              </span>
              <h2
                id="report-result-title"
                className="mt-3 text-base font-semibold text-gray-900"
              >
                {dialog === "success"
                  ? "Report submitted successfully"
                  : "Unsuccessful submission"}
              </h2>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-gray-500">
                {dialog === "success"
                  ? `Your report has been sent to ${installment.product.vendor.name}. They'll review your concern and update you when there's a resolution.`
                  : "We couldn't send your report right now. Please check your connection and try again."}
              </p>
              {dialog === "success" ? (
                <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
                  <Link
                    href={`/dashboards/customer-dashboard/my-purchases/${installment.id}`}
                    onClick={() => setDialog("closed")}
                    className="inline-flex h-9 items-center justify-center rounded-lg bg-green-700 px-4 text-[11px] font-semibold text-white hover:bg-green-800"
                  >
                    View Purchase
                  </Link>
                  <button
                    type="button"
                    onClick={copyPurchaseLink}
                    className="h-9 rounded-lg bg-green-50 px-4 text-[11px] font-medium text-green-800 hover:bg-green-100"
                  >
                    Copy purchase link
                  </button>
                </div>
              ) : (
                <div className="mt-5 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDialog("form")}
                    className="h-9 rounded-lg bg-green-700 px-4 text-[11px] font-semibold text-white hover:bg-green-800"
                  >
                    Try Again
                  </button>
                  <button
                    type="button"
                    onClick={() => setDialog("closed")}
                    className="h-9 rounded-lg bg-green-50 px-4 text-[11px] font-medium text-green-800 hover:bg-green-100"
                  >
                    Cancel
                  </button>
                </div>
              )}
              {dialog === "success" && (
                <button
                  type="button"
                  onClick={() => {
                    resetReport();
                    setDialog("closed");
                  }}
                  className="mt-3 inline-flex items-center gap-1 text-[10px] font-medium text-gray-500 hover:text-gray-800"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  Close
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </>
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

export default function CustomerPaymentDetailPage() {
  const params = useParams<{ id: string }>();

  return (
    <DashboardShell>
      {() => <PaymentDetail paymentId={params.id} />}
    </DashboardShell>
  );
}
