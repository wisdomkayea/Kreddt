export type VendorVerificationStatus =
  | "DRAFT"
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "SKIPPED";

const DISMISSED_REMINDER_PREFIX = "kreddt.vendor-verification-dismissed:";

export function needsVendorVerification(status: VendorVerificationStatus) {
  return status !== "PENDING" && status !== "APPROVED";
}

export function isVendorVerificationReminderDismissed(vendorId: string) {
  return (
    typeof window !== "undefined" &&
    window.sessionStorage.getItem(`${DISMISSED_REMINDER_PREFIX}${vendorId}`) ===
      "true"
  );
}

export function dismissVendorVerificationReminder(vendorId: string) {
  window.sessionStorage.setItem(
    `${DISMISSED_REMINDER_PREFIX}${vendorId}`,
    "true",
  );
}

export function clearVendorVerificationReminderDismissals() {
  if (typeof window === "undefined") return;
  for (let index = window.sessionStorage.length - 1; index >= 0; index -= 1) {
    const key = window.sessionStorage.key(index);
    if (key?.startsWith(DISMISSED_REMINDER_PREFIX)) {
      window.sessionStorage.removeItem(key);
    }
  }
}
