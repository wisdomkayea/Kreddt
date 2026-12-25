"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  CircleAlert,
  LoaderCircle,
  WalletCards,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import type { CustomerInstallment } from "../../payment/types";
import { formatNaira } from "../utils";

interface WalletResponse {
  balance: number;
  demoEnabled: boolean;
}

type WalletPaymentResult = {
  balance: number;
  installment: {
    id: string;
    amountPaid: number;
    balance: number;
    status: CustomerInstallment["status"];
  };
};

type PaymentStep = "wallet" | "top-up" | "confirm-top-up" | "success";

export function PaymentFlowModal({
  installment,
  amountDue,
  installmentNumber,
  dueDate,
  onClose,
  onPaid,
}: {
  installment: CustomerInstallment;
  amountDue: number;
  installmentNumber: number;
  dueDate: Date | null;
  onClose: () => void;
  onPaid: (result: WalletPaymentResult) => Promise<void>;
}) {
  const [step, setStep] = useState<PaymentStep>("wallet");
  const [wallet, setWallet] = useState<WalletResponse | null>(null);
  const [topUpAmount, setTopUpAmount] = useState("");
  const [loadingWallet, setLoadingWallet] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [topUpRequestId, setTopUpRequestId] = useState("");
  const [paymentRequestId, setPaymentRequestId] = useState("");

  useEffect(() => {
    document.body.style.overflow = "hidden";
    apiFetch<WalletResponse>("/api/customer/wallet")
      .then((result) => {
        setWallet(result);
        const shortfall = Math.max(0, amountDue - result.balance);
        setTopUpAmount(shortfall.toFixed(2));
      })
      .catch((cause: unknown) => {
        setError(
          cause instanceof Error
            ? cause.message
            : "Could not load your Kreddt Wallet.",
        );
      })
      .finally(() => setLoadingWallet(false));
    return () => {
      document.body.style.overflow = "";
    };
  }, [amountDue]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, submitting]);

  async function confirmTopUp() {
    const amount = Number(topUpAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a top-up amount greater than zero.");
      return;
    }
    setError("");
    setSubmitting(true);
    const requestId = topUpRequestId || globalThis.crypto.randomUUID();
    setTopUpRequestId(requestId);
    try {
      const result = await apiFetch<WalletResponse>("/api/customer/wallet/top-ups", {
        method: "POST",
        body: JSON.stringify({ amount, requestId }),
      });
      setWallet(result);
      setNotice(`${formatNaira(amount)} demo funds added to your wallet.`);
      setTopUpRequestId("");
      setStep("wallet");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "The demo top-up could not be completed.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function payFromWallet() {
    setError("");
    setSubmitting(true);
    const requestId = paymentRequestId || globalThis.crypto.randomUUID();
    setPaymentRequestId(requestId);
    try {
      const result = await apiFetch<WalletPaymentResult>(
        "/api/customer/wallet/payments",
        {
          method: "POST",
          body: JSON.stringify({
            installmentId: installment.id,
            amount: amountDue,
            requestId,
          }),
        },
      );
      await onPaid(result);
      setWallet((current) =>
        current ? { ...current, balance: result.balance } : current,
      );
      setPaymentRequestId("");
      setStep("success");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Your wallet payment could not be completed.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const enoughBalance = (wallet?.balance ?? 0) >= amountDue;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-gray-950/40 p-3 pt-16 sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="installment-payment-title"
        className="w-full max-w-md rounded-xl bg-white p-5 shadow-2xl sm:p-6"
      >
        {step !== "success" && (
          <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
            <h2 id="installment-payment-title" className="text-lg font-semibold text-gray-900">
              {step === "wallet"
                ? "Make Payment"
                : step === "top-up"
                  ? "Add funds to your wallet"
                  : "Confirm demo top-up"}
            </h2>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              aria-label="Close payment dialog"
              className="rounded-full p-1.5 text-gray-500 hover:bg-gray-100"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {error && (
          <div role="alert" className="mb-4 flex gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
            <CircleAlert className="mt-0.5 shrink-0" size={15} />
            <span>{error}</span>
          </div>
        )}

        {notice && step === "wallet" && (
          <p role="status" className="mb-4 rounded-lg bg-green-50 px-3 py-2.5 text-xs font-medium text-green-800">
            {notice}
          </p>
        )}

        {step === "wallet" && (
          <div>
            <div className="rounded-lg bg-gray-50 p-4">
              <p className="text-xs text-gray-500">Amount due · Installment {installmentNumber}</p>
              <p className="ledger-figure mt-1 text-2xl font-bold text-gray-900">
                {formatNaira(amountDue)}
              </p>
              <p className="mt-1 truncate text-xs text-gray-500">{installment.product.name}</p>
              {dueDate && (
                <p className="mt-1 text-[11px] text-gray-500">
                  Due {dueDate.toLocaleDateString("en-NG", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              )}
            </div>

            <div className="mt-4 rounded-lg border border-gray-200 p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-50 text-green-700">
                  <WalletCards size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900">Kreddt Wallet</p>
                  <p className="mt-0.5 text-xs text-gray-500">
                    Pay securely from your wallet balance.
                  </p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs">
                <span className="text-gray-500">Available balance</span>
                <span className="ledger-figure font-semibold text-gray-900">
                  {loadingWallet ? "Loading…" : formatNaira(wallet?.balance ?? 0)}
                </span>
              </div>
            </div>

            {wallet?.demoEnabled && (
              <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-[11px] leading-5 text-amber-800">
                Demo wallet: simulated funds only. No real money is transferred.
              </p>
            )}

            {!loadingWallet && wallet && (
              enoughBalance ? (
                <button
                  type="button"
                  onClick={payFromWallet}
                  disabled={submitting}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-60"
                >
                  {submitting && <LoaderCircle size={16} className="animate-spin" />}
                  Pay {formatNaira(amountDue)} from wallet
                </button>
              ) : wallet.demoEnabled ? (
                <div className="mt-4">
                  <p className="mb-3 text-xs text-amber-700">
                    Add {formatNaira(amountDue - wallet.balance)} to your wallet to continue.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setTopUpRequestId("");
                      setStep("top-up");
                    }}
                    className="w-full rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700"
                  >
                    Top up wallet by bank transfer
                  </button>
                </div>
              ) : (
                <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
                  Your wallet balance is insufficient. Wallet funding is not available in this environment.
                </p>
              )
            )}
          </div>
        )}

        {step === "top-up" && (
          <div>
            <button
              type="button"
              onClick={() => {
                setError("");
                setStep("wallet");
              }}
              className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-800"
            >
              <ArrowLeft size={14} /> Back to wallet
            </button>
            <p className="text-sm font-semibold text-gray-900">Bank transfer top-up · Demo</p>
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
              No bank account or payment gateway is connected. This demo simulates
              a top-up and does not accept or move real money.
            </div>
            <label className="mt-4 block text-xs font-medium text-gray-700">
              Amount to add
              <div className="mt-1 flex h-10 items-center rounded-md border border-gray-200 bg-white px-3 focus-within:border-green-600">
                <span className="mr-2 text-gray-500">₦</span>
                <input
                  type="number"
                  min="1"
                  max="5000000"
                  step="0.01"
                  value={topUpAmount}
                  disabled={submitting}
                  onChange={(event) => {
                    setTopUpAmount(event.target.value);
                    setTopUpRequestId("");
                  }}
                  className="w-full bg-transparent text-sm outline-none"
                  required
                />
              </div>
            </label>
            <button
              type="button"
              onClick={() => {
                const amount = Number(topUpAmount);
                if (!Number.isFinite(amount) || amount <= 0) {
                  setError("Enter a top-up amount greater than zero.");
                  return;
                }
                setError("");
                setStep("confirm-top-up");
              }}
              className="mt-4 w-full rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700"
            >
              Continue
            </button>
          </div>
        )}

        {step === "confirm-top-up" && (
          <div>
            <p className="text-sm font-medium text-gray-900">Confirm your demo top-up</p>
            <p className="mt-2 text-xs leading-5 text-gray-500">
              Add <strong className="ledger-figure text-gray-900">{formatNaira(Number(topUpAmount))}</strong> in simulated funds to your Kreddt Wallet?
              No real transfer will take place.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setStep("top-up")}
                disabled={submitting}
                className="flex-1 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmTopUp}
                disabled={submitting}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-60"
              >
                {submitting && <LoaderCircle size={16} className="animate-spin" />}
                Confirm demo top-up
              </button>
            </div>
          </div>
        )}

        {step === "success" && (
          <div className="py-3 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-green-600">
              <CheckCircle2 size={26} />
            </span>
            <h2 id="installment-payment-title" className="mt-4 text-lg font-semibold text-gray-900">
              Payment successful
            </h2>
            <p className="mx-auto mt-2 max-w-xs text-xs leading-5 text-gray-500">
              {formatNaira(amountDue)} was paid from your Kreddt Wallet and applied
              to this installment.
            </p>
            {wallet?.demoEnabled && (
              <p className="mt-2 text-[11px] font-medium text-amber-700">
                This was a demo wallet payment; no real funds moved.
              </p>
            )}
            <Link
              href="/dashboards/customer-dashboard/installments"
              onClick={onClose}
              className="mt-5 inline-flex items-center justify-center rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700"
            >
              Back to my installments
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
