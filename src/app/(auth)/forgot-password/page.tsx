"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, Mail } from "lucide-react";
import {
  AuthCard,
  AuthField,
  AuthFrame,
  authInputClassName,
  authPrimaryButtonClassName,
} from "@/components/auth/AuthFrame";
import { useNotifier } from "@/components/ui/ToastNotification";
import { apiFetch } from "@/lib/api-client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { presentError } = useNotifier();

  async function sendResetLink(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await apiFetch("/api/auth/password/forgot", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setSent(true);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not send reset instructions.",
      );
      presentError(requestError, "Could not send reset instructions");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthFrame>
      {sent ? (
        <div className="w-full max-w-[348px] text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary-strong">
            <Mail className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-5 font-heading text-2xl font-semibold tracking-tight">
            Check your email
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-auth-muted">
            If an account exists for{" "}
            <span className="font-medium text-auth-ink">{email}</span>, reset
            instructions are on the way.
          </p>
          {/* <a
            href={`mailto:${encodeURIComponent(email)}`}
            className={`${authPrimaryButtonClassName} mt-8`}
          >
            Open email app
          </a> */}
          <p className="mt-5 text-xs text-auth-muted">
            Didn&apos;t receive the email?{" "}
            <button
              type="button"
              onClick={() => setSent(false)}
              className="font-medium text-primary-strong hover:underline focus-visible:outline-2 focus-visible:outline-ring"
            >
              <a href="">Try again</a>
            </button>
          </p>
          <Link
            href="/login"
            className="mt-6 inline-flex items-center gap-2 text-xs text-auth-muted hover:text-auth-ink focus-visible:outline-2 focus-visible:outline-ring"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to log in
          </Link>
        </div>
      ) : (
        <div className="w-full max-w-[348px]">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary-strong">
            <KeyRound className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-center font-heading text-2xl font-semibold tracking-tight">
            Forgot password?
          </h1>
          <p className="mt-2 text-center text-sm text-auth-muted">
            No worries, we&apos;ll send you reset instructions.
          </p>
          <AuthCard>
            <form onSubmit={sendResetLink} className="space-y-5">
              <AuthField id="email" label="Enter your email address">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  aria-invalid={Boolean(error)}
                  className={authInputClassName}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError("");
                  }}
                />
              </AuthField>
              {error && (
                <p role="alert" className="text-xs text-auth-error">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={loading || !email.trim()}
                className={authPrimaryButtonClassName}
              >
                {loading ? "Sending..." : "Reset Password"}
              </button>
            </form>
          </AuthCard>
          <Link
            href="/login"
            className="mx-auto mt-6 flex w-fit items-center gap-2 text-xs text-auth-muted hover:text-auth-ink focus-visible:outline-2 focus-visible:outline-ring"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to log in
          </Link>
        </div>
      )}
    </AuthFrame>
  );
}
