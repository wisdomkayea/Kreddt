"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardBody } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useNotifier } from "@/components/ui/ToastNotification";
import { apiFetch } from "@/lib/api-client";
import {
  dismissVendorVerificationReminder,
  isVendorVerificationReminderDismissed,
  needsVendorVerification,
  type VendorVerificationStatus,
} from "@/lib/vendor-verification";
import {
  formatDate,
  formatMoney,
  formatMoneyNumber,
  formatTime,
} from "@/lib/formatters";

import CompletedIcon from "../../../../../assets/icons/completed.svg";
import CloseIcon from "../../../../../assets/icons/close.svg";
import EyeIcon from "../../../../../assets/icons/eye.svg";
import EyeOffIcon from "../../../../../assets/icons/eye-off.svg";
import MoneyIcon from "../../../../../assets/icons/money-icon.svg";
import OutstandingIcon from "../../../../../assets/icons/outstanding-icon.svg";
import RevenueIcon from "../../../../../assets/icons/revenue-icon.svg";
import WalletIcon from "../../../../../assets/icons/wallet-icon.svg";
import NairaCurrency from "../../../../../assets/icons/naira-currency.svg";

import type { SessionUser } from "@/types";
import Link from "next/link";
import Image, { type StaticImageData } from "next/image";
import headerImage from "../../../../../assets/images/Header.jpg";

interface VendorDashboardData {
  totalCustomers: number;
  totalRevenue: number;
  walletBalance: number;
  outstandingPayments: number;
  analytics: {
    totalInstallments: number;
    activeInstallments: number;
    completedInstallments: number;
    defaultedInstallments: number;
    totalBilled: number;
    totalPaid: number;
    averageTicketSize: number;
    collectionRatePct: number;
    defaultRatePct: number;
    paymentsLast30Days: number;
    newPlansLast30Days: number;
    recentPayments: Array<{
      id: string;
      amount: number;
      paidAt: string;
      customerName: string;
      productName: string;
    }>;
  };
}

function reference(id: string) {
  return `KRD-${id
    .replace(/[^0-9a-z]/gi, "")
    .slice(-5)
    .toUpperCase()
    .padStart(5, "0")}`;
}

function SummaryStat({
  label,
  value,
  icon,
  currency = false,
}: {
  label: string;
  value: string;
  icon: StaticImageData;
  currency?: boolean;
}) {
  return (
    <Card className="rounded-2xl border-gray-200 p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-normal leading-4 text-gray-500">{label}</p>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100">
          <Image src={icon} alt="" width={16} height={16} className="h-4 w-4" />
        </div>
      </div>
      <div className="ledger-figure mt-3 flex items-center gap-1 text-[24px] font-bold leading-7 text-gray-900">
        {currency && (
          <Image
            src={NairaCurrency}
            alt=""
            width={12}
            height={12}
            className="h-3 w-auto brightness-0 opacity-60"
          />
        )}
        <span>{value}</span>
      </div>
    </Card>
  );
}

function VendorView() {
  const [data, setData] = useState<VendorDashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [walletBalanceVisible, setWalletBalanceVisible] = useState(true);
  const { presentError } = useNotifier();

  useEffect(() => {
    apiFetch<VendorDashboardData>("/api/dashboard")
      .then((payload) => {
        setData(payload);
        setError(null);
      })
      .catch((err) => {
        setError("Could not load dashboard data.");
        presentError(err, "Could not load dashboard data");
      });
  }, [presentError]);

  if (!data && !error) return <LoadingBlock />;

  if (!data && error) {
    return (
      <Card className="p-5">
        <p className="text-sm text-ink/60">{error}</p>
      </Card>
    );
  }

  const dashboardData = data as VendorDashboardData;

  const collectionWidth = Math.max(
    0,
    Math.min(100, dashboardData.analytics.collectionRatePct),
  );
  const recentPayments = dashboardData.analytics.recentPayments ?? [];

  return (
    <div className="space-y-4">
      <div
        className="relative overflow-hidden rounded-[14px] bg-cover bg-center px-8 py-10 text-white"
        style={{ backgroundImage: `url(${headerImage.src})` }}
      >
        <div className="relative flex items-center gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white">
              <Image
                src={WalletIcon}
                alt=""
                width={20}
                height={20}
                className="h-5 w-5"
              />
            </div>
            <div>
              <p className="text-sm font-medium leading-5 text-white/80">
                Kreddt Wallet
              </p>
             <div className="flex items-center gap-2 h-10">
               <p className="ledger-figure text-[32px] font-[600] leading-10 tracking-normal">
                {walletBalanceVisible 
                  ? (
                    <span className="inline-flex items-center gap-2">
                      <Image
                        src={NairaCurrency}
                        alt=""
                        width={18}
                        height={18}
                        className="h-[18px] w-auto"
                      />
                      <span>
                        {formatMoneyNumber(dashboardData.walletBalance, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    </span>
                  )
                  : "****"}
               </p>
                
               <button
                  type="button"
                  onClick={() => setWalletBalanceVisible((visible) => !visible)}
                  className="rounded-full bg-white/15 p-1.5 text-white/90"
                  aria-label={
                    walletBalanceVisible ? "Hide wallet balance" : "Show wallet balance"
                  }
                  aria-pressed={walletBalanceVisible}
                >
                  <Image
                    src={walletBalanceVisible ? EyeIcon : EyeOffIcon}
                    alt=""
                    width={16}
                    height={16}
                    className="h-4 w-4 brightness-0 invert"
                  />
               </button>
             </div>
            </div>
          </div>
          
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryStat
          label="Total Revenue"
          value={formatMoneyNumber(dashboardData.totalRevenue)}
          icon={RevenueIcon}
          currency
        />
        <SummaryStat
          label="Total Billed"
          value={formatMoneyNumber(dashboardData.analytics.totalBilled)}
          icon={MoneyIcon}
          currency
        />
        <SummaryStat
          label="Outstanding Balances"
          value={formatMoneyNumber(dashboardData.outstandingPayments)}
          icon={OutstandingIcon}
          currency
        />
        <SummaryStat
          label="Completed Installments"
          value={String(dashboardData.analytics.completedInstallments)}
          icon={CompletedIcon}
        />
      </div>

      <Card className="rounded-2xl border-gray-200 p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold leading-5 text-gray-900">
              Collection Rate
            </p>
            <p className="mt-1 text-xs font-normal leading-4 text-gray-500">
              {formatMoney(dashboardData.analytics.totalPaid)} paid out of{" "}
              {formatMoney(dashboardData.analytics.totalBilled)} billed
            </p>
          </div>
          <span className="ledger-figure rounded-full bg-green-100 px-3 py-1 text-sm font-semibold leading-5 text-green-700">
            {dashboardData.analytics.collectionRatePct.toFixed(1)}%
          </span>
        </div>
        <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-gray-200">
          <div
            className="h-full rounded-full bg-amber-400"
            style={{ width: `${collectionWidth}%` }}
          />
        </div>
      </Card>

      <Card className="rounded-2xl border-gray-200 p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3  border-b border-gray-200 pb-2">
          <div className="">
            <p className="text-[18px] font-bold leading-9 text-gray-900">
              Recent Transactions
            </p>
            <p className="text-xs font-normal leading-4 text-gray-500">
              Latest Payments
            </p>
          </div>
          {recentPayments.length > 0 && (
            <Link
              href="/dashboards/vendor/payment"
              className="shrink-0 rounded-[10px] border border-gray-200 px-4 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-50"
            >
              View More
            </Link>
          )}
        </div>
        <div className="mt-4 divide-y divide-gray-200">
          {recentPayments.length === 0 && (
            <p className="py-4 text-center text-sm text-gray-500">
              No payments recorded yet.
            </p>
          )}
          {recentPayments.map((payment) => (
            <div
              key={payment.id}
              className="flex items-start justify-between gap-3 py-4"
            >
              <div className="min-w-0">
                <p className="text-[13px] font-medium leading-5 text-gray-900">
                  {payment.customerName} installment payment received for{" "}
                  {payment.productName}
                </p>
                <p className="mt-1 text-[11px] font-normal leading-4 text-gray-500">
                  {formatDate(payment.paidAt, { locale: "en-GB" })} ·{" "}
                  {formatTime(payment.paidAt)} ·{" "}
                  <span className="font-mono">{reference(payment.id)}</span>
                </p>
              </div>
              <span
                className="ledger-figure shrink-0 text-[15px] font-bold leading-5 text-gray-900"
                style={{ fontFamily: "Geist" }}
              >
                {formatMoney(payment.amount).replace("₦", "₦ ")}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function LoadingBlock() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-28 w-full rounded-3xl" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index} className="rounded-2xl p-5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-3 h-8 w-28" />
          </Card>
        ))}
      </div>
      <Card>
        <CardBody className="space-y-3 p-6">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </CardBody>
      </Card>
    </div>
  );
}

function VendorVerificationReminder({ vendorId }: { vendorId: string }) {
  const [visible, setVisible] = useState(false);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch<{
      profile: { verificationStatus: VendorVerificationStatus } | null;
    }>("/api/vendor/business-profile")
      .then(({ profile }) => {
        if (!active) return;
        const status = profile?.verificationStatus ?? "DRAFT";
        setVisible(
          needsVendorVerification(status) &&
            !isVendorVerificationReminderDismissed(vendorId),
        );
        setLoadError(false);
      })
      .catch(() => {
        if (active) setLoadError(true);
      });

    return () => {
      active = false;
    };
  }, [vendorId]);

  if (loadError) {
    return (
      <p role="status" className="text-xs text-red-600">
        Business verification status could not be loaded. Refresh to try again.
      </p>
    );
  }
  if (!visible) return null;

  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
      <div>
        <p className="text-sm font-semibold text-amber-950">
          Complete your vendor verification
        </p>
        <p className="mt-1 text-xs text-amber-900/80">
          Submit your business details and CAC document to finish verifying
          your account.
        </p>
        <Link
          href="/dashboards/vendor/settings?section=BUSINESS"
          className="mt-2 inline-flex text-xs font-semibold text-amber-950 underline underline-offset-2"
        >
          Continue verification
        </Link>
      </div>
      <button
        type="button"
        onClick={() => {
          dismissVendorVerificationReminder(vendorId);
          setVisible(false);
        }}
        className="rounded p-1 text-amber-900 hover:bg-amber-100"
        aria-label="Dismiss business verification reminder"
      >
        <Image
          src={CloseIcon}
          alt=""
          width={16}
          height={16}
          className="h-4 w-4"
        />
      </button>
    </div>
  );
}

export default function VendorHubDashboardPage() {
  return (
    <DashboardShell>
      {(session: SessionUser) => (
        <div className="space-y-4">
          <div className="">
            <h1 className="text-[26px] font-bold leading-[48px] text-gray-900">
              Welcome, {session.name}
            </h1>
            <p className="text-sm font-normal leading-5 text-gray-500">
              Here&apos;s an overview of your vendor activity
            </p>
          </div>
          <VendorVerificationReminder vendorId={session.sub} />
          <VendorView />
        </div>
      )}
    </DashboardShell>
  );
}
