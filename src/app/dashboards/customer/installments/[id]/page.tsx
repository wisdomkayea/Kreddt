"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  CircleAlert,
  FileText,
  LoaderCircle,
  Package,
  WalletCards,
  X,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { apiFetch } from "@/lib/api-client";
import type { CustomerInstallment } from "../../payment/types";
import { PaymentFlowModal } from "./PaymentFlowModal";
import {
  buildSchedule,
  dueAmount,
  formatNaira,
  nextScheduledPayment,
  numericAmount,
  planDisplayStatus,
  type PlanDisplayStatus,
} from "../utils";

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

function PaymentStatus({ status }: { status: string }) {
  const style =
    status === "PAID"
      ? "bg-green-50 text-green-700"
      : status === "OVERDUE"
        ? "bg-red-50 text-red-700"
        : status === "DUE_SOON"
          ? "bg-amber-50 text-amber-700"
          : "bg-gray-100 text-gray-600";
  const label =
    status === "PAID"
      ? "Paid"
      : status === "OVERDUE"
        ? "Overdue"
        : status === "DUE_SOON"
          ? "Due soon"
          : "Upcoming";
  return (
    <span
      className={`inline-flex rounded-full px-2 py-1 text-[10px] font-semibold ${style}`}
    >
      {label}
    </span>
  );
}

function Metric({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white px-4 py-3.5 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] text-gray-500">{label}</p>
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <WalletCards size={13} />
        </span>
      </div>
      <p
        className={`ledger-figure mt-2 text-lg font-bold ${accent ? "text-green-700" : "text-gray-900"}`}
      >
        {value}
      </p>
    </div>
  );
}

function InstallmentDetail({ id }: { id: string }) {
  const [installment, setInstallment] = useState<CustomerInstallment | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [agreementOpen, setAgreementOpen] = useState(false);
  const [acceptingAgreement, setAcceptingAgreement] = useState(false);
  const [agreementError, setAgreementError] = useState("");
  const [schedulePage, setSchedulePage] = useState(0);

  const loadInstallment = useCallback(
    async (showLoading = true) => {
      if (showLoading) setLoading(true);
      setLoadError("");
      try {
        const plans =
          await apiFetch<CustomerInstallment[]>("/api/installments");
        setInstallment(plans.find((plan) => plan.id === id) ?? null);
      } catch (error) {
        setLoadError(
          error instanceof Error
            ? error.message
            : "Could not load this installment.",
        );
      } finally {
        if (showLoading) setLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    void loadInstallment();
  }, [loadInstallment]);

  useEffect(() => {
    if (!agreementOpen) return;

    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !acceptingAgreement) {
        setAgreementOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [agreementOpen, acceptingAgreement]);

  const schedule = useMemo(
    () => (installment ? buildSchedule(installment) : []),
    [installment],
  );
  const nextPayment = nextScheduledPayment(schedule);
  const status = installment
    ? planDisplayStatus(installment, schedule)
    : "IN_PROGRESS";
  const total = numericAmount(installment?.totalAmount);
  const paid = numericAmount(installment?.amountPaid);
  const balance = numericAmount(installment?.balance);
  const progress = total > 0 ? Math.min(100, (paid / total) * 100) : 0;
  const payableAmount = Math.min(
    balance,
    nextPayment
      ? dueAmount(nextPayment)
      : numericAmount(
          installment?.repaymentPreview?.suggestedInstallmentAmount,
        ) || balance,
  );
  const scheduledPaidCount = schedule.filter(
    (entry) => entry.status === "PAID",
  ).length;
  const rowsPerPage = 5;
  const pageCount = Math.max(1, Math.ceil(schedule.length / rowsPerPage));
  const visibleSchedule = schedule.slice(
    schedulePage * rowsPerPage,
    (schedulePage + 1) * rowsPerPage,
  );
  const policyAccepted = Boolean(installment?.policyAcceptedAt);
  const hasAgreement = Boolean(installment?.policyTemplateContent?.trim());
  const planReference = installment
    ? `PLN-${installment.id
        .replace(/[^a-z0-9]/gi, "")
        .slice(-6)
        .toUpperCase()}`
    : "";

  const handlePaid = useCallback(async () => {
    await loadInstallment(false);
  }, [loadInstallment]);

  async function acceptAgreement() {
    if (!installment) return;

    setAgreementError("");
    setAcceptingAgreement(true);
    try {
      const result = await apiFetch<{ acceptedAt: string }>(
        `/api/installments/${installment.id}/policy/agree`,
        { method: "POST" },
      );
      setInstallment((current) =>
        current ? { ...current, policyAcceptedAt: result.acceptedAt } : current,
      );
      setAgreementOpen(false);
      if (balance > 0 && payableAmount > 0) setPaymentOpen(true);
    } catch (error) {
      setAgreementError(
        error instanceof Error
          ? error.message
          : "Could not accept this agreement.",
      );
    } finally {
      setAcceptingAgreement(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4" aria-label="Loading installment details">
        <div className="h-6 w-48 animate-pulse rounded bg-gray-200" />
        <div className="h-20 animate-pulse rounded-xl bg-white" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className="h-20 animate-pulse rounded-lg bg-white"
            />
          ))}
        </div>
        <div className="h-52 animate-pulse rounded-xl bg-white" />
        <div className="h-64 animate-pulse rounded-xl bg-white" />
      </div>
    );
  }

  if (loadError || !installment) {
    return (
      <div className="space-y-4">
        <Link
          href="/dashboards/customer/installments"
          className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-green-700"
        >
          <ArrowLeft size={16} /> Back to my installments
        </Link>
        <div
          role={loadError ? "alert" : "status"}
          className="rounded-xl border border-gray-200 bg-white p-5 text-sm text-gray-600"
        >
          {loadError || "This installment plan could not be found."}
          {loadError && (
            <button
              type="button"
              onClick={() => void loadInstallment()}
              className="ml-2 font-semibold text-green-700 underline"
            >
              Try again
            </button>
          )}
        </div>
      </div>
    );
  }

  const canPay =
    balance > 0 &&
    payableAmount > 0 &&
    (!installment.policyTemplateContent?.trim() || policyAccepted);

  return (
    <div className="space-y-4">
      <Link
        href="/dashboards/customer/installments"
        className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 hover:text-green-700"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full border border-gray-200 bg-white">
          <ArrowLeft size={15} />
        </span>
        Back to my installments
      </Link>

      <section className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          {installment.product.imageUrl ? (
            <Image
              src={installment.product.imageUrl}
              alt=""
              width={64}
              height={64}
              unoptimized
              className="h-16 w-16 shrink-0 rounded-lg border border-gray-100 object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-500">
              {installment.product.kind === "PACKAGE" ? (
                <Package size={23} />
              ) : (
                <WalletCards size={22} />
              )}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-semibold text-gray-900">
                {installment.product.name}
              </h1>
              <span
                className={`rounded-full px-2 py-1 text-[10px] font-semibold ${STATUS_STYLE[status]}`}
              >
                {STATUS_LABEL[status]}
              </span>
            </div>
            <p className="mt-1 text-xs text-gray-600">
              Vendor:{" "}
              <span className="font-medium text-gray-800">
                {installment.product.vendor.name}
              </span>
              {installment.product.kind === "PACKAGE" ? " · Package" : ""}
            </p>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-gray-500">
              <span>
                Plan reference:{" "}
                <strong className="font-medium text-gray-700">
                  {planReference}
                </strong>
              </span>
              <span>Started: {dateLabel(installment.createdAt)}</span>
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-stretch gap-1 sm:items-end">
            <button
              type="button"
              onClick={() => setPaymentOpen(true)}
              disabled={!canPay}
              title={
                installment.policyTemplateContent?.trim() && !policyAccepted
                  ? "Accept the installment agreement before paying"
                  : undefined
              }
              className="inline-flex items-center justify-center gap-2 rounded-md bg-green-600 px-4 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <WalletCards size={15} />
              Make Payment
            </button>
            {installment.policyTemplateContent?.trim() && !policyAccepted && (
              <span className="text-[10px] text-amber-700">
                Accept agreement to pay
              </span>
            )}
          </div>
        </div>
      </section>

      <section
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Installment totals"
      >
        <Metric label="Purchase Amount" value={formatNaira(total)} />
        <Metric label="Total Paid to Date" value={formatNaira(paid)} accent />
        <Metric label="Remaining Balance" value={formatNaira(balance)} />
        <Metric
          label="Next Due Installment"
          value={nextPayment ? formatNaira(dueAmount(nextPayment)) : "—"}
        />
      </section>

      <section className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">
              Payment Progress
            </h2>
            <p className="mt-0.5 text-xs text-gray-500">
              {scheduledPaidCount} of {schedule.length} scheduled installments
              paid
            </p>
          </div>
          <p className="text-xs font-medium text-gray-700">
            {formatNaira(paid)} paid of {formatNaira(total)} total
            <span className="ml-2 text-green-700">
              ({Math.round(progress)}%)
            </span>
          </p>
        </div>
        <div
          className="mt-3 h-2 overflow-hidden rounded-full bg-[#f3e8df]"
          role="progressbar"
          aria-label="Overall installment payment progress"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-green-800 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-2 flex flex-wrap justify-between gap-2 text-[10px] text-gray-500">
          <span>
            Plan started{" "}
            {dateLabel(
              installment.repaymentPreview?.startDate ?? installment.createdAt,
            )}
          </span>
          <span>
            {installment.repaymentPreview
              ? `Estimated completion ${dateLabel(installment.repaymentPreview.estimatedCompletionDate)}`
              : "Completion date not available"}
          </span>
        </div>
      </section>

      {status === "OVERDUE" && balance > 0 && (
        <div className="flex items-center gap-2 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          <CircleAlert size={15} />
          {nextPayment?.status === "OVERDUE"
            ? `Overdue ${formatNaira(dueAmount(nextPayment))} · Due ${dateLabel(nextPayment.dueDate)}`
            : `${formatNaira(balance)} remains outstanding on this overdue plan.`}
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-4 py-3">
          <h2 className="text-sm font-semibold text-gray-900">
            Installment Schedule
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[690px] text-left text-xs">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-3 font-medium">Installment</th>
                <th className="px-4 py-3 font-medium">Due Date</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Recorded / Paid Date</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visibleSchedule.map((entry) => (
                <tr key={entry.number} className="text-gray-700">
                  <td className="px-4 py-3.5">
                    Installment {entry.number} of {entry.count}
                  </td>
                  <td className="px-4 py-3.5">{dateLabel(entry.dueDate)}</td>
                  <td className="ledger-figure px-4 py-3.5 font-medium">
                    {formatNaira(entry.amount)}
                    {entry.paidAmount > 0 && entry.status !== "PAID" && (
                      <span className="ml-1 text-[10px] text-gray-500">
                        ({formatNaira(entry.paidAmount)} paid)
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">{dateLabel(entry.recordedAt)}</td>
                  <td className="px-4 py-3.5">
                    <PaymentStatus status={entry.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3 text-xs text-gray-500">
          <span>
            Page {schedulePage + 1} of {pageCount}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={schedulePage === 0}
              onClick={() => setSchedulePage((page) => Math.max(0, page - 1))}
              className="rounded-md border border-gray-200 px-3 py-1.5 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={schedulePage + 1 >= pageCount}
              onClick={() =>
                setSchedulePage((page) => Math.min(pageCount - 1, page + 1))
              }
              className="rounded-md border border-gray-200 px-3 py-1.5 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-green-50 text-green-700">
            {hasAgreement ? <FileText size={17} /> : <CheckCircle2 size={17} />}
          </span>
          <div className="min-w-0 flex-1">
            {hasAgreement ? (
              <button
                type="button"
                onClick={() => {
                  setAgreementError("");
                  setAgreementOpen(true);
                }}
                aria-haspopup="dialog"
                className="text-left text-xs font-semibold text-gray-900 underline decoration-gray-300 underline-offset-2 hover:text-green-700"
              >
                {installment.policyTemplateName || "Installment Agreement"}
              </button>
            ) : (
              <p className="text-xs font-semibold text-gray-900">
                Installment Agreement
              </p>
            )}

            <p className="mt-1 text-[10px] text-gray-500">
              {hasAgreement
                ? `Ref: ${planReference} · ${policyAccepted ? `Accepted ${dateLabel(installment.policyAcceptedAt)}` : "Acceptance required"}`
                : "No agreement has been attached to this plan."}
            </p>


          </div>

          
          {hasAgreement && !policyAccepted && (
            <button
              className="inline-flex items-center justify-center gap-2 rounded-md bg-green-600 px-4 py-2 text-xs font-semibold text-white hover:bg-green-700"
              onClick={() => {
                setAgreementError("");
                setAgreementOpen(true);
              }}
            >
              Review Agreement
            </button>
          )}
        </div>
      </section>

      {agreementOpen && hasAgreement && (
        <div
          className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-gray-950/40 p-3 pt-12 sm:items-center sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !acceptingAgreement) {
              setAgreementOpen(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="installment-agreement-title"
            className="w-full max-w-2xl rounded-xl bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="mb-4 flex items-start justify-between gap-4 border-b border-gray-100 pb-3">
              <div>
                <h2
                  id="installment-agreement-title"
                  className="text-base font-semibold text-gray-900"
                >
                  {installment.policyTemplateName || "Installment Agreement"}
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Review the agreement terms before continuing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAgreementOpen(false)}
                disabled={acceptingAgreement}
                aria-label="Close agreement dialog"
                className="rounded-full p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <div className="max-h-[55vh] overflow-y-auto whitespace-pre-wrap rounded-lg border border-gray-100 bg-gray-50 p-4 text-xs leading-5 text-gray-700">
              {installment.policyTemplateContent}
            </div>

            {agreementError && (
              <p role="alert" className="mt-3 text-xs font-medium text-red-700">
                {agreementError}
              </p>
            )}

            <div className="mt-4 flex flex-col-reverse justify-end gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => setAgreementOpen(false)}
                disabled={acceptingAgreement}
                className="rounded-md border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Close
              </button>
              {!policyAccepted && (
                <button
                  type="button"
                  onClick={() => void acceptAgreement()}
                  disabled={acceptingAgreement}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-green-600 px-4 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {acceptingAgreement && (
                    <LoaderCircle size={14} className="animate-spin" />
                  )}
                  Accept and Continue
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      {paymentOpen && (
        <PaymentFlowModal
          installment={installment}
          amountDue={payableAmount}
          installmentNumber={nextPayment?.number ?? 1}
          dueDate={nextPayment?.dueDate ?? null}
          onClose={() => setPaymentOpen(false)}
          onPaid={handlePaid}
        />
      )}
    </div>
  );
}

export default function VendorCustomerInstallmentDetailPage() {
  const params = useParams<{ id: string }>();
  return (
    <DashboardShell>
      {() => <InstallmentDetail id={params.id} />}
    </DashboardShell>
  );
}
