"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import {
  AuthAccountPrompt,
  AuthCard,
  AuthField,
  AuthFrame,
  authInputClassName,
  authPrimaryButtonClassName,
} from "@/components/auth/AuthFrame";
import { useNotifier } from "@/components/ui/ToastNotification";
import { apiFetch } from "@/lib/api-client";
import { getAuthErrorMessage } from "@/lib/auth-errors";
import { createClient } from "@/lib/client";
import { roleHomePath } from "@/lib/role-routes";
import type { SessionUser } from "@/types";

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const { success, error: notifyError } = useNotifier();

  useEffect(() => {
    const url = new URL(window.location.href);
    const failure = url.searchParams.get("error");
    const message =
      failure === "confirmation"
        ? "That verification link is invalid or expired. Request a new email."
        : failure === "profile"
          ? "Your verified account profile could not be found. Please contact support."
          : "";

    if (message) {
      setFormError(message);
      notifyError(message);
      url.searchParams.delete("error");
      window.history.replaceState({}, "", `${url.pathname}${url.search}`);
    }
  }, [notifyError]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setFormError("");

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });

      if (error) {
        const message = getAuthErrorMessage(error, "sign-in");
        setFormError(message);
        notifyError(message);
        return;
      }

      const { session } = await apiFetch<{ session: SessionUser | null }>(
        "/api/auth/me",
      );
      if (!session) {
        const { error: signOutError } = await supabase.auth.signOut({
          scope: "local",
        });
        if (signOutError) {
          throw new Error(
            "Your account profile could not be found and the session could not be cleared. Please contact support.",
          );
        }
        throw new Error(
          "Your account profile could not be found. Please contact support.",
        );
      }

      success("Login successful. Welcome back.");
      router.replace(roleHomePath(session.role));
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not log you in.";
      setFormError(message);
      notifyError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthFrame>
      <div className="w-full max-w-[348px]">
        <h1 className="mb-6 text-center font-heading text-2xl font-semibold tracking-tight">
          Sign into your account
        </h1>
        <AuthCard>
          <form onSubmit={handleSubmit} className="space-y-4">
            <AuthField
              id="email"
              label="Email Address"
              error={formError || undefined}
            >
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                aria-invalid={Boolean(formError)}
                aria-describedby={formError ? "email-error" : undefined}
                className={authInputClassName}
                onChange={(event) => {
                  setForm({ ...form, email: event.target.value });
                  setFormError("");
                }}
              />
            </AuthField>

            <AuthField id="password" label="Password">
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={form.password}
                  aria-invalid={Boolean(formError)}
                  className={`${authInputClassName} pr-11`}
                  onChange={(event) => {
                    setForm({ ...form, password: event.target.value });
                    setFormError("");
                  }}
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center rounded-r-md text-auth-muted focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </AuthField>

            <div className="-mt-2 text-right">
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-primary-strong underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Forgot Password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading || !form.email.trim() || !form.password}
              className={authPrimaryButtonClassName}
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        </AuthCard>

        <AuthAccountPrompt>
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="font-semibold text-primary-strong hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            Create Account
          </Link>
        </AuthAccountPrompt>
      </div>
    </AuthFrame>
  );
}
