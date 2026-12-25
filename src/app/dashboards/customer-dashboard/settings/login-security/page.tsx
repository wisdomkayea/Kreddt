"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  Monitor,
} from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

type SecurityProfile = { passwordChangedAt: string | null };
type PasswordForm = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

const emptyForm: PasswordForm = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

export default function LoginSecurityPage() {
  const [passwordChangedAt, setPasswordChangedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<PasswordForm>(emptyForm);
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    apiFetch<SecurityProfile>("/api/customer/settings/password")
      .then((security) => setPasswordChangedAt(security.passwordChangedAt))
      .catch((cause: unknown) => {
        setError(cause instanceof Error ? cause.message : "Could not load security settings.");
      })
      .finally(() => setLoading(false));
  }, []);

  const rules = [
    { label: "At least 8 characters", valid: form.newPassword.length >= 8 },
    { label: "One uppercase letter", valid: /[A-Z]/.test(form.newPassword) },
    { label: "One number", valid: /[0-9]/.test(form.newPassword) },
    { label: "One special character", valid: /[^A-Za-z0-9]/.test(form.newPassword) },
  ];

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (rules.some((rule) => !rule.valid)) {
      setError("Your new password does not meet all the requirements.");
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      setError("The new passwords do not match.");
      return;
    }
    if (form.newPassword === form.currentPassword) {
      setError("Choose a password you have not used for this account.");
      return;
    }

    setSaving(true);
    try {
      const result = await apiFetch<{ passwordChangedAt: string }>(
        "/api/customer/settings/password",
        { method: "PATCH", body: JSON.stringify(form) },
      );
      setPasswordChangedAt(result.passwordChangedAt);
      setForm(emptyForm);
      setSuccess("Your password has been updated.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update your password.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/dashboards/customer-dashboard/settings"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink/60 hover:text-forest-700"
      >
        <ArrowLeft size={17} />
        Settings
      </Link>

      <header>
        <h1 className="text-2xl font-semibold text-ink">Login &amp; Security</h1>
        <p className="mt-2 text-sm text-ink/60">
          Keep your sign-in details secure and up to date.
        </p>
      </header>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          <Check size={17} />
          {success}
        </div>
      )}

      <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
            <KeyRound size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold text-ink">Password</h2>
            <p className="mt-1 text-sm text-ink/55">
              Change your password regularly to help protect your account.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2 rounded-xl bg-canvas px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <span className="font-medium text-ink">Last changed</span>
          <span className="text-ink/60">
            {loading
              ? "Loading…"
              : passwordChangedAt
                ? new Date(passwordChangedAt).toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })
                : "Not recorded"}
          </span>
        </div>

        <form onSubmit={changePassword} className="mt-6 space-y-5">
          <label className="block text-sm font-medium text-ink">
            Current password
            <span className="relative mt-2 block">
              <Input
                type={showPasswords ? "text" : "password"}
                autoComplete="current-password"
                value={form.currentPassword}
                onChange={(event) =>
                  setForm((current) => ({ ...current, currentPassword: event.target.value }))
                }
                required
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/45 hover:text-ink"
                aria-label={showPasswords ? "Hide password" : "Show password"}
                onClick={() => setShowPasswords((visible) => !visible)}
              >
                {showPasswords ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </span>
          </label>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block text-sm font-medium text-ink">
              New password
              <Input
                className="mt-2"
                type={showPasswords ? "text" : "password"}
                autoComplete="new-password"
                value={form.newPassword}
                onChange={(event) =>
                  setForm((current) => ({ ...current, newPassword: event.target.value }))
                }
                required
              />
            </label>
            <label className="block text-sm font-medium text-ink">
              Confirm new password
              <Input
                className="mt-2"
                type={showPasswords ? "text" : "password"}
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(event) =>
                  setForm((current) => ({ ...current, confirmPassword: event.target.value }))
                }
                required
              />
            </label>
          </div>

          <ul className="grid gap-2 sm:grid-cols-2" aria-label="Password requirements">
            {rules.map((rule) => (
              <li key={rule.label} className="flex items-center gap-2 text-xs text-ink/60">
                {rule.valid ? (
                  <CheckCircle2 size={15} className="text-green-700" />
                ) : (
                  <Circle size={15} className="text-ink/30" />
                )}
                {rule.label}
              </li>
            ))}
          </ul>

          <div className="flex justify-end border-t border-line pt-5">
            <Button type="submit" disabled={saving || loading}>
              {saving && <LoaderCircle className="animate-spin" size={16} />}
              Update password
            </Button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
            <Monitor size={20} />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-ink">Active sessions</h2>
            <p className="mt-1 text-sm text-ink/55">
              You are viewing this account from your current signed-in session.
            </p>
          </div>
        </div>
        <div className="mt-5 rounded-xl border border-line px-4 py-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-ink">This device</p>
              <p className="mt-1 text-xs text-ink/55">Current session</p>
            </div>
            <span className="inline-flex w-fit rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-800">
              Active now
            </span>
          </div>
        </div>
        <p className="mt-4 text-xs leading-5 text-ink/50">
          Managing or signing out other devices is not available yet. If you do not
          recognize activity on this account, change your password above.
        </p>
      </section>
    </div>
  );
}
