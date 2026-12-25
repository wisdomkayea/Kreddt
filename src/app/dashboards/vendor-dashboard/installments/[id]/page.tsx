"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Skeleton, SkeletonText } from "@/components/ui/Skeleton";
import { useNotifier } from "@/components/ui/ToastNotification";
import { apiFetch } from "@/lib/api-client";
import type { SessionUser } from "@/types";
import { ArrowLeft, Banknote, CheckCircle2, LockKeyhole, Package, Search, Truck } from "lucide-react";

interface Payment {
  id: string;
  amount: string;
  paidAt: string;
  method?: "CASH" | "TRANSFER" | "SYSTEM" | "WALLET";
  source?: "MANUAL" | "AUTO";
  reference?: string | null;
}

interface Installment {
  id: string;
  totalAmount: string;
  amountPaid: string;
  balance: string;
  downPaymentAmount: string;
  status: "ACTIVE" | "COMPLETED" | "DEFAULTED";
  deliveryReleaseType:
    | "AFTER_ALL_INSTALLMENTS"
    | "AFTER_INSTALLMENT_COUNT"
    | "AFTER_PERCENTAGE"
    | "AFTER_MONTHS";
  deliveryReleaseInstallment?: number | null;
  deliveryReleasePercentage?: string | null;
  deliveryReleaseMonths?: number | null;
  deliveryMethod?: "PICKUP" | "DELIVERY" | null;
  pickupLocation?: string | null;
  deliveryAddress?: string | null;
  expectedDeliveryDate?: string | null;
  deliveryFee?: string;
  deliveryInstructions?: string | null;
  recipientIsProxy?: boolean;
  recipientName?: string | null;
  recipientPhone?: string | null;
  policyTemplateName?: string | null;
  policyTemplateContent?: string | null;
  policyAppliedAt?: string | null;
  policyAcceptedAt?: string | null;
  repaymentPreview?: {
    repaymentFrequency: "DAILY" | "WEEKLY" | "MONTHLY";
    numberOfInstallments: number;
    suggestedInstallmentAmount: number;
    estimatedMonthlyPayment: number;
    startDate: string;
    estimatedCompletionDate: string;
  } | null;
  product: { name: string; price?: string; imageUrl?: string | null; vendor?: { name: string } };
  customer: { name: string; email: string };
  payments: Payment[];
}

function naira(n: number | string) {
  return `₦${Number(n).toLocaleString("en-NG")}`;
}

function RecordPaymentForm({
  installmentId,
  onDone,
  balance,
  customerName,
}: {
  installmentId: string;
  onDone: () => void;
  balance: number;
  customerName: string;
}) {
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [method, setMethod] = useState<"Transfer" | "Cash">("Transfer");
  const [reference, setReference] = useState("");
  const [loading, setLoading] = useState(false);
  const { success, presentError } = useNotifier();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await apiFetch("/api/payments", {
        method: "POST",
        body: JSON.stringify({
          installmentId,
          amount: Number(amount),
          date,
          method,
          reference: reference.trim() || undefined,
        }),
      });
      setAmount("");
      setReference("");
      success("Payment recorded.");
      onDone();
    } catch (err) {
      presentError(err, "Could not record payment");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wide text-ink/55">
          Customer
        </span>
        <div className="flex h-10 items-center rounded-md border border-line bg-white px-3 text-xs text-ink">
          <span>{customerName}</span>
        </div>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wide text-ink/55">
            Amount received (NGN)
          </span>
          <Input
            id="amount"
            type="number"
            min="1"
            max={balance}
            required
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className="h-10 text-xs"
          />
          <span className="mt-1 block text-[10px] text-ink/55">
            Outstanding balance: {naira(balance)}
          </span>
        </label>
        <fieldset>
          <legend className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-ink/55">
            Payment channel
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {(["Transfer", "Cash"] as const).map((option) => (
              <label
                key={option}
                className={`flex h-10 cursor-pointer items-center gap-2 rounded-md border px-2 text-xs ${
                  method === option
                    ? "border-primary-600 bg-primary-50 text-primary-700"
                    : "border-line bg-white text-ink/75"
                }`}
              >
                <input
                  type="radio"
                  name="payment-method"
                  value={option}
                  checked={method === option}
                  onChange={() => setMethod(option)}
                  className="h-3 w-3 accent-primary-600"
                />
                {option === "Transfer" ? "Bank Transfer" : "Cash"}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block">
          <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wide text-ink/55">
            Session ID / POS reference
          </span>
          <Input
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            className="h-10 text-xs"
            maxLength={120}
            placeholder="Optional reference"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wide text-ink/55">
            Payment execution date
          </span>
          <Input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="h-10 text-xs"
          />
        </label>
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            setAmount("");
            setReference("");
            setDate(new Date().toISOString().slice(0, 10));
            setMethod("Transfer");
          }}
          className="h-9 rounded-md bg-[#F5F0EB] text-xs text-[#7A6F63]"
        >
          Clear Entry
        </Button>
        <Button type="submit" size="sm" disabled={loading} className="h-9 rounded-md bg-[#0B5D2E] px-4 text-xs text-white hover:bg-[#0A4F28]">
          {loading ? "Recording..." : "Record"}
        </Button>
      </div>
    </form>
  );
}

function InstallmentDetail({
  session,
  id,
}: {
  session: SessionUser;
  id: string;
}) {
  const [installment, setInstallment] = useState<Installment | null>(null);
  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [agreeingPolicy, setAgreeingPolicy] = useState(false);
  const [paymentSearch, setPaymentSearch] = useState("");
  const [paymentPage, setPaymentPage] = useState(1);
  const { presentError } = useNotifier();

  const load = useCallback(() => {
    apiFetch<Installment[]>("/api/installments")
      .then((all) => {
        const found = all.find((i) => i.id === id);
        setInstallment((found as any) ?? null);
      })
      .catch((err) => presentError(err, "Could not load installment details"));
  }, [id, presentError]);
  useEffect(load, [load]);

  if (!installment) {
    return (
      <div className="space-y-6 max-w-2xl">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-52" />
            <Skeleton className="mt-2 h-4 w-72" />
          </div>
          <Skeleton className="h-7 w-20" />
        </div>

        <Card className="p-5">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="mt-4 h-2 w-full" />
          <Skeleton className="mt-4 h-4 w-44" />
        </Card>

        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-36" />
          </CardHeader>
          <CardBody>
            <SkeletonText lines={4} />
          </CardBody>
        </Card>
      </div>
    );
  }

  const progress = Math.min(
    100,
    Math.max(
      0,
      Number(installment.totalAmount) > 0
        ? (Number(installment.amountPaid) / Number(installment.totalAmount)) * 100
        : 0,
    ),
  );
  const repaymentPreview = installment.repaymentPreview;
  const totalAmount = Number(installment.totalAmount);
  const downPaymentAmount = Number(installment.downPaymentAmount ?? 0);
  const installmentCount = repaymentPreview?.numberOfInstallments ?? 1;
  const frequency = repaymentPreview?.repaymentFrequency ?? "MONTHLY";
  const releaseInstallment =
    installment.deliveryReleaseInstallment ?? installmentCount;
  const monthInstallmentCount =
    frequency === "DAILY"
      ? (installment.deliveryReleaseMonths ?? 0) * 30
      : frequency === "WEEKLY"
        ? (installment.deliveryReleaseMonths ?? 0) * 4.345
        : installment.deliveryReleaseMonths ?? 0;
  const releaseRatio =
    installment.deliveryReleaseType === "AFTER_ALL_INSTALLMENTS"
      ? 1
      : installment.deliveryReleaseType === "AFTER_INSTALLMENT_COUNT"
        ? Math.min(1, releaseInstallment / installmentCount)
        : installment.deliveryReleaseType === "AFTER_PERCENTAGE"
          ? Number(installment.deliveryReleasePercentage ?? 100) / 100
          : Math.min(1, monthInstallmentCount / installmentCount);
  const releaseAmount =
    installment.deliveryReleaseType === "AFTER_PERCENTAGE"
      ? totalAmount * releaseRatio
      : downPaymentAmount +
        Math.max(0, totalAmount - downPaymentAmount) * releaseRatio;
  const planStartDate = repaymentPreview
    ? new Date(repaymentPreview.startDate)
    : null;
  const now = new Date();
  const elapsedMonths = planStartDate
    ? Math.max(
        0,
        (now.getFullYear() - planStartDate.getFullYear()) * 12 +
          now.getMonth() -
          planStartDate.getMonth() -
          (now.getDate() < planStartDate.getDate() ? 1 : 0),
      )
    : 0;
  const releaseProgress = Math.min(
    100,
    Math.max(0, (releaseAmount / Math.max(1, totalAmount)) * 100),
  );
  const releaseReached =
    Number(installment.amountPaid) + 0.01 >= releaseAmount &&
    (installment.deliveryReleaseType !== "AFTER_MONTHS" ||
      elapsedMonths >= (installment.deliveryReleaseMonths ?? 0));
  const releaseLabel =
    installment.deliveryReleaseType === "AFTER_ALL_INSTALLMENTS"
      ? "After all installments"
      : installment.deliveryReleaseType === "AFTER_INSTALLMENT_COUNT"
        ? `After installment ${releaseInstallment} of ${installmentCount}`
        : installment.deliveryReleaseType === "AFTER_PERCENTAGE"
          ? `After ${Number(installment.deliveryReleasePercentage)}% of the purchase price is paid`
          : `After ${installment.deliveryReleaseMonths} months and the equivalent repayment progress`;
  const policyRequired = Boolean(
    installment.policyTemplateContent &&
    installment.policyTemplateContent.trim().length > 0,
  );
  const policyAccepted = Boolean(installment.policyAcceptedAt);
  const currentInstallment = installment;
  const paymentPageSize = 5;
  const matchingPayments = installment.payments.filter((payment) => {
    const query = paymentSearch.trim().toLowerCase();
    return (
      !query ||
      payment.reference?.toLowerCase().includes(query) ||
      payment.method?.toLowerCase().includes(query) ||
      new Date(payment.paidAt).toLocaleDateString("en-NG").toLowerCase().includes(query)
    );
  });
  const paymentTotalPages = Math.max(1, Math.ceil(matchingPayments.length / paymentPageSize));
  const visiblePayments = matchingPayments.slice(
    (paymentPage - 1) * paymentPageSize,
    paymentPage * paymentPageSize,
  );

  async function agreePolicy() {
    if (!policyRequired || policyAccepted || agreeingPolicy) return;
    setAgreeingPolicy(true);
    try {
      await apiFetch(
        `/api/installments/${currentInstallment.id}/policy/agree`,
        {
          method: "POST",
        },
      );
      setShowPolicyModal(false);
      load();
    } catch (err) {
      presentError(err, "Could not apply policy agreement");
    } finally {
      setAgreeingPolicy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1020px] space-y-4 pb-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-ink/55">
            <Link href="/dashboards/vendor-dashboard/installments" className="hover:text-forest-700">
              <ArrowLeft className="mr-1 inline h-3 w-3" /> Installment Plans
            </Link>
            <span>/</span>
            <span>KRD-{installment.id.slice(-5).toUpperCase()}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[20px] font-bold leading-7 text-gray-900">
              Plan #KRD-{installment.id.slice(-5).toUpperCase()}
            </h1>
            <span className={`rounded-sm px-2 py-1 text-[10px] font-semibold uppercase ${
              installment.status === "COMPLETED"
                ? "bg-green-100 text-green-800"
                : installment.status === "DEFAULTED"
                  ? "bg-red-100 text-red-700"
                  : "bg-amber-100 text-amber-800"
            }`}>
              {installment.status === "ACTIVE" ? "Active" : installment.status.toLowerCase()}
            </span>
          </div>
        </div>
        {session.role === "VENDOR" && installment.status !== "COMPLETED" && (
          <a
            href="#record-payment"
            className="inline-flex h-9 items-center rounded-md bg-primary-500 px-4 text-xs font-semibold text-white hover:bg-primary-600"
          >
            Record Payment
          </a>
        )}
      </header>

      <section
        className="relative overflow-hidden rounded-lg bg-primary-600 px-4 py-4 text-white sm:px-5 sm:py-5"
        style={{
          backgroundImage:
            "repeating-radial-gradient(ellipse at 76% 48%, transparent 0 15px, rgba(255,255,255,.07) 16px 17px, transparent 18px 30px)",
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-white/75">Plan Fiscal Summary</p>
            <p className="mt-3 text-[10px] font-medium uppercase text-white/75">Total contract value</p>
            <p className="ledger-figure mt-0.5 text-[26px] font-bold leading-8 sm:text-[30px]">
              {naira(installment.totalAmount)}
            </p>
          </div>
          <span className="rounded-sm bg-forest-900/35 px-2 py-1 text-[10px] font-medium">
            {installment.status === "COMPLETED" ? "Completed" : installment.status === "DEFAULTED" ? "Defaulted" : `${Math.round(progress)}% Settled`}
          </span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-4 sm:max-w-[430px]">
          <div>
            <p className="text-[9px] uppercase text-white/70">Total paid</p>
            <p className="ledger-figure mt-0.5 text-sm font-bold">{naira(installment.amountPaid)}</p>
            <p className="text-[10px] text-white/75">{installment.payments.length} transaction{installment.payments.length === 1 ? "" : "s"}</p>
          </div>
          <div>
            <p className="text-[9px] uppercase text-white/70">Outstanding</p>
            <p className="ledger-figure mt-0.5 text-sm font-bold">{naira(installment.balance)}</p>
            {repaymentPreview && <p className="text-[10px] text-white/75">{naira(repaymentPreview.suggestedInstallmentAmount)} per payment</p>}
          </div>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-line bg-white p-3">
          <h2 className="text-[11px] font-bold uppercase text-gray-900">Customer</h2>
          <div className="mt-3 flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest-50 text-xs font-semibold text-forest-700">
              {installment.customer.name.split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-ink">{installment.customer.name}</p>
              <p className="truncate text-[10px] text-ink/55">{installment.customer.email}</p>
            </div>
          </div>
          <div className="mt-3 rounded-md bg-canvas/70 px-2.5 py-2">
            <p className="text-[9px] font-semibold uppercase text-ink/50">History</p>
            <p className="mt-0.5 text-[11px] font-semibold text-ink">{installment.payments.length} payment{installment.payments.length === 1 ? "" : "s"} recorded</p>
            <p className="text-[10px] text-ink/55">{repaymentPreview ? `${repaymentPreview.numberOfInstallments} ${repaymentPreview.repaymentFrequency.toLowerCase()} installments` : "Installment schedule"}</p>
          </div>
        </div>

        <div className="rounded-lg border border-line bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[11px] font-bold text-gray-900">
              {policyRequired ? "Signed Agreement" : "Agreement"}
            </h2>
            <span className={`text-[9px] font-semibold ${policyAccepted ? "text-forest-700" : policyRequired ? "text-amber-700" : "text-ink/45"}`}>
              {policyAccepted ? "Accepted" : policyRequired ? "Pending" : "Not attached"}
            </span>
          </div>
          {policyRequired ? (
            <>
              <p className="mt-3 text-[11px] font-medium text-ink">{installment.policyTemplateName}</p>
              <p className="mt-1 line-clamp-3 text-[10px] leading-4 text-ink/60">{installment.policyTemplateContent}</p>
              <button type="button" onClick={() => setShowPolicyModal(true)} className="mt-2 text-[10px] font-medium text-forest-700 underline">
                View agreement
              </button>
              {session.role === "CUSTOMER" && !policyAccepted && (
                <button type="button" onClick={() => setShowPolicyModal(true)} className="ml-3 text-[10px] font-semibold text-forest-700">
                  Review & agree
                </button>
              )}
            </>
          ) : (
            <p className="mt-3 text-[10px] leading-4 text-ink/55">No payment policy was attached to this installment plan.</p>
          )}
        </div>

        <div className="rounded-lg border border-line bg-white p-3">
          <h2 className="text-[11px] font-bold uppercase text-gray-900">Product</h2>
          <div className="mt-3 flex gap-2.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md bg-canvas">
              {installment.product.imageUrl ? (
                <img src={installment.product.imageUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <Package className="h-5 w-5 text-ink/45" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink">{installment.product.name}</p>
              <p className="text-[10px] text-ink/55">Plan amount: {naira(installment.totalAmount)}</p>
              {installment.product.price && <p className="text-[10px] text-forest-700">{naira(installment.product.price)} product price</p>}
            </div>
          </div>
          <div className="mt-2 border-t border-line pt-2 text-[10px] leading-4 text-ink/60">
            <p className="flex items-center gap-1 font-medium text-ink">
              {installment.deliveryMethod === "DELIVERY" ? <Truck className="h-3 w-3" /> : <Package className="h-3 w-3" />}
              {installment.deliveryMethod === "DELIVERY" ? "Delivery" : installment.deliveryMethod === "PICKUP" ? "Customer pickup" : "Fulfillment not specified"}
            </p>
            {(installment.deliveryAddress || installment.pickupLocation) && <p className="mt-0.5 break-words">{installment.deliveryMethod === "DELIVERY" ? installment.deliveryAddress : installment.pickupLocation}</p>}
            {installment.expectedDeliveryDate && <p>Expected: {new Date(installment.expectedDeliveryDate).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}</p>}
            {Number(installment.deliveryFee ?? 0) > 0 && <p>Delivery fee: {naira(installment.deliveryFee ?? 0)}</p>}
            {installment.deliveryInstructions && <p className="mt-1 line-clamp-2">{installment.deliveryInstructions}</p>}
            {installment.recipientIsProxy && <p>Recipient: {installment.recipientName} · {installment.recipientPhone}</p>}
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-line bg-white px-3 py-3.5 sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[11px] font-semibold text-ink">{installment.customer.name}'s Payment Progress</h2>
            <span className="rounded-sm bg-canvas px-1.5 py-0.5 text-[9px] text-ink/70">{progress.toFixed(2)}% Settled</span>
          </div>
          <p className="ledger-figure text-[11px] font-semibold text-forest-700">{naira(installment.amountPaid)} / {naira(installment.totalAmount)}</p>
        </div>
        <div className="relative mt-2.5 h-2 overflow-visible rounded-full bg-[#EDE7E3]">
          <div className="h-full rounded-full bg-[#0B5D2E]" style={{ width: `${progress}%` }} />
          {installment.deliveryReleaseType !== "AFTER_ALL_INSTALLMENTS" && (
            <span
              role="img"
              aria-label={`Delivery release mark at ${releaseProgress}%`}
              title={releaseLabel}
              className="absolute top-[-3px] h-3.5 w-1 rounded-full bg-amber-500"
              style={{ left: `${Math.min(99, Math.max(1, releaseProgress))}%` }}
            />
          )}
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2 text-[9px] leading-3 text-ink/60">
          <div>
            <p className="font-semibold text-forest-700">Plan start</p>
            <p>{repaymentPreview ? new Date(repaymentPreview.startDate).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "2-digit" }) : "—"}</p>
          </div>
          {installment.deliveryReleaseType !== "AFTER_ALL_INSTALLMENTS" && (
            <div className="text-center">
              <p className="font-semibold text-amber-700">Release mark</p>
              <p>{naira(releaseAmount)} required</p>
              <p>{releaseLabel}</p>
              {installment.deliveryReleaseType === "AFTER_MONTHS" && <p>{elapsedMonths} of {installment.deliveryReleaseMonths} months elapsed</p>}
            </div>
          )}
          <div className="text-right">
            <p className="font-semibold text-ink">Plan completion</p>
            <p>{repaymentPreview ? new Date(repaymentPreview.estimatedCompletionDate).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "2-digit" }) : naira(installment.balance) + " outstanding"}</p>
          </div>
        </div>
        <div className={`mt-2 flex items-center gap-1.5 text-[10px] font-medium ${releaseReached ? "text-forest-700" : "text-amber-700"}`}>
          {releaseReached ? <CheckCircle2 className="h-3 w-3" /> : <LockKeyhole className="h-3 w-3" />}
          {releaseReached ? "Ready for release" : `Release pending · ${releaseLabel}`}
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-line bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-3 py-3 sm:px-4">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-semibold text-ink">Payment History</h2>
            <span className="rounded-full bg-green-50 px-1.5 py-0.5 text-[9px] font-semibold text-forest-700">{installment.payments.length}</span>
          </div>
          <label className="relative block w-full sm:max-w-[280px]">
            <span className="sr-only">Search payment history</span>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink/40" />
            <Input
              value={paymentSearch}
              onChange={(event) => {
                setPaymentSearch(event.target.value);
                setPaymentPage(1);
              }}
              className="h-8 rounded-md bg-canvas/60 pl-8 text-[10px]"
              placeholder="Search date or reference"
            />
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[10px]">
            <thead className="bg-canvas/50 text-ink/60">
              <tr>
                <th className="px-3 py-2 font-medium sm:px-4">Date</th>
                <th className="px-3 py-2 font-medium">Amount paid</th>
                <th className="px-3 py-2 font-medium">Payment channel</th>
                <th className="px-3 py-2 font-medium">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {visiblePayments.map((payment) => (
                <tr key={payment.id} className="text-ink/80">
                  <td className="px-3 py-3 sm:px-4">{new Date(payment.paidAt).toLocaleDateString("en-NG")}</td>
                  <td className="ledger-figure px-3 py-3 font-semibold text-ink">{naira(payment.amount)}</td>
                  <td className="px-3 py-3">{payment.source === "AUTO" ? "Auto" : payment.method === "WALLET" ? "Kreddt Wallet" : payment.method === "TRANSFER" ? "Bank Transfer" : payment.method === "CASH" ? "Cash" : "System"}</td>
                  <td className="px-3 py-3">{payment.reference || "—"}</td>
                </tr>
              ))}
              {visiblePayments.length === 0 && (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-ink/50">No payment history found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-line px-3 py-2.5 text-[10px] text-ink/60 sm:px-4">
          <span>Page {paymentPage} of {paymentTotalPages}</span>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" className="h-7 px-2 text-[10px]" onClick={() => setPaymentPage((page) => Math.max(1, page - 1))} disabled={paymentPage === 1}>Previous</Button>
            <Button variant="secondary" size="sm" className="h-7 px-2 text-[10px]" onClick={() => setPaymentPage((page) => Math.min(paymentTotalPages, page + 1))} disabled={paymentPage === paymentTotalPages}>Next</Button>
          </div>
        </div>
      </section>

      {session.role === "VENDOR" && installment.status !== "COMPLETED" && (
        <section id="record-payment" className="scroll-mt-4 rounded-lg border border-line bg-white p-4 sm:p-5">
          <div className="mb-4 flex items-start gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-forest-900 text-white"><Banknote className="h-4 w-4" /></span>
            <div>
              <h2 className="text-[16px] font-semibold leading-5 text-ink">Record Customer Payment</h2>
              <p className="text-[10px] text-ink/55">Record a payment against {installment.customer.name}&apos;s installment plan.</p>
            </div>
          </div>
          {policyRequired && !policyAccepted && (
            <p className="mb-3 rounded-md border border-gold-300 bg-gold-50 px-3 py-2 text-xs text-ink/70">
              Payments are blocked until the customer agrees to the applied policy template.
            </p>
          )}
          <RecordPaymentForm
            installmentId={installment.id}
            customerName={installment.customer.name}
            balance={Number(installment.balance)}
            onDone={load}
          />
        </section>
      )}

      {showPolicyModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-line bg-white p-6 shadow-card">
            <h2 className="text-xl font-semibold text-ink">
              {installment.policyTemplateName ?? "Policy template"}
            </h2>
            <p className="mt-1 text-sm text-ink/50">
              Please review and agree before starting payments.
            </p>
            <div className="mt-4 max-h-[320px] overflow-auto whitespace-pre-wrap rounded-md border border-line bg-canvas/20 p-4 text-sm text-ink/75">
              {installment.policyTemplateContent}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setShowPolicyModal(false)}
              >
                Close
              </Button>
              <Button onClick={agreePolicy} disabled={agreeingPolicy}>
                {agreeingPolicy ? "Applying..." : "Apply Policy Template"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function VendorHubInstallmentDetailPage() {
  const params = useParams<{ id: string }>();
  return (
    <DashboardShell>
      {(session) => <InstallmentDetail session={session} id={params.id} />}
    </DashboardShell>
  );
}
