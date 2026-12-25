"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import {
  needsVendorVerification,
  type VendorVerificationStatus,
} from "@/lib/vendor-verification";
import type { Role } from "@/types";

type Props = {
  title: string;
  name: string;
  role: Role;
};

export function TopNav({ title, name, role }: Props) {
  const initial = name?.trim()?.charAt(0)?.toUpperCase() || "U";
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [verificationStatus, setVerificationStatus] =
    useState<VendorVerificationStatus | null>(null);
  const [notificationsError, setNotificationsError] = useState(false);
  const [notificationRetryKey, setNotificationRetryKey] = useState(0);

  useEffect(() => {
    if (role !== "VENDOR") return;
    let active = true;
    apiFetch<{
      profile: { verificationStatus: VendorVerificationStatus } | null;
    }>("/api/vendor/business-profile")
      .then(({ profile }) => {
        if (active) {
          setVerificationStatus(profile?.verificationStatus ?? "DRAFT");
          setNotificationsError(false);
        }
      })
      .catch(() => {
        if (active) setNotificationsError(true);
      });

    return () => {
      active = false;
    };
  }, [notificationRetryKey, role]);

  const hasVerificationReminder =
    role === "VENDOR" &&
    verificationStatus !== null &&
    needsVendorVerification(verificationStatus);

  return (
    <header className="sticky top-0 z-30 hidden items-center justify-between bg-primary-600 px-8 py-4 md:flex">
      <h1 className="text-xl font-semibold text-white">{title}</h1>
      <div className="flex items-center gap-4">
        <div className="relative">
          <button
            type="button"
            className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white text-primary-600 hover:bg-white/90"
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
            onClick={() => setNotificationsOpen((open) => !open)}
          >
            <Bell className="h-4 w-4" />
            {hasVerificationReminder && (
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-primary-600 bg-red-500" />
            )}
          </button>
          {notificationsOpen && (
            <div
              className="absolute right-0 top-12 z-50 w-80 rounded-xl border border-line bg-white p-3 text-ink shadow-lg"
              role="region"
              aria-label="Notifications"
            >
              {hasVerificationReminder ? (
                <Link
                  href="/dashboards/vendor-dashboard/settings?section=BUSINESS"
                  onClick={() => setNotificationsOpen(false)}
                  className="block rounded-lg p-3 hover:bg-canvas/60"
                >
                  <p className="text-sm font-semibold">
                    Complete business verification
                  </p>
                  <p className="mt-1 text-xs text-ink/60">
                    Add your CAC details and document to finish verifying your
                    vendor account.
                  </p>
                </Link>
              ) : notificationsError ? (
                <div className="p-3 text-sm text-ink/60">
                  <p>Notifications could not be loaded.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setNotificationsError(false);
                      setVerificationStatus(null);
                      setNotificationRetryKey((current) => current + 1);
                    }}
                    className="mt-2 font-semibold text-primary-600 underline"
                  >
                    Retry
                  </button>
                </div>
              ) : verificationStatus === null && role === "VENDOR" ? (
                <p className="p-3 text-sm text-ink/60">
                  Loading notifications...
                </p>
              ) : (
                <p className="p-3 text-sm text-ink/60">
                  You&apos;re all caught up.
                </p>
              )}
            </div>
          )}
        </div>
        <div className="relative cursor-pointer">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-sm font-semibold text-primary-600">
            {initial}
          </div>
          <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-sky-500" />
        </div>
      </div>
    </header>
  );
}
