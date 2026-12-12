"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound } from "lucide-react";
import {
  AuthCard,
  AuthField,
  AuthFrame,
  authInputClassName,
  authPrimaryButtonClassName,
} from "@/components/auth/AuthFrame";
import { useNotifier } from "@/components/ui/ToastNotification";
import { apiFetch } from "@/lib/api-client";

export default function ResetPasswordPage() {
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { success, presentError } = useNotifier();

  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get("token") ?? "");
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!token) {
      setError("This reset link is invalid or has expired.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      await apiFetch("/api/auth/password/reset", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      setCompleted(true);
      success("Your password has been reset.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not reset your password.",
      );
      presentError(requestError, "Could not reset your password");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthFrame>
      {completed ? (
        <div className="w-full max-w-[348px] text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary-strong">
            <CheckCircle2 className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-5 font-heading text-2xl font-semibold tracking-tight">
            Password Reset
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-auth-muted">
            Your password has been successfully reset. Click below to log in.
          </p>
          <Link
            href="/login"
            className={`${authPrimaryButtonClassName} mt-8`}
          >
            Continue
          </Link>
        </div>
      ) : (
        <div className="w-full max-w-[348px]">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary-strong">
            <KeyRound className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-center font-heading text-2xl font-semibold tracking-tight">
            Set new password
          </h1>
          <p className="mt-2 text-center text-sm text-auth-muted">
            Choose a password you haven&apos;t used before.
          </p>
          <AuthCard>
            <form onSubmit={handleSubmit} className="space-y-5">
              <AuthField id="password" label="New Password">
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    maxLength={128}
                    value={password}
                    className={`${authInputClassName} pr-11`}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setError("");
                    }}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center rounded-r-md text-auth-muted focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-auth-muted">
                  Must be 8 characters long
                </p>
              </AuthField>
              <AuthField id="confirmPassword" label="Confirm Password">
                <div className="relative">
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    className={`${authInputClassName} pr-11`}
                    onChange={(event) => {
                      setConfirmPassword(event.target.value);
                      setError("");
                    }}
                  />
                  <button
                    type="button"
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                    onClick={() => setShowConfirmPassword((value) => !value)}
                    className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center rounded-r-md text-auth-muted focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </AuthField>
              {error && (
                <p role="alert" className="text-xs text-auth-error">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={loading || !password || !confirmPassword}
                className={authPrimaryButtonClassName}
              >
                {loading ? "Resetting..." : "Reset Password"}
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
