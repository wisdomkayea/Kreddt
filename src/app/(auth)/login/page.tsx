"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { AuthAccountPrompt, AuthCard, AuthField, AuthFrame, authInputClassName, authPrimaryButtonClassName } from "@/components/auth/AuthFrame";
import { useNotifier } from "@/components/ui/ToastNotification";
import { apiFetch } from "@/lib/api-client";
import { createClient } from "@/lib/client";
import { roleHomePath } from "@/lib/role-routes";
import type { Role } from "@/types";

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const { success, presentError } = useNotifier();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setFormError("");
    try {
      const result = await apiFetch<{ user: { role: Role } }>(
        "/api/auth/login",
        {
          method: "POST",
          body: JSON.stringify({
            email: form.identifier.trim(),
            password: form.password,
          }),
        },
      );

      try {
        const supabase = createClient();
        await supabase.auth.signInWithPassword({
          email: form.identifier.trim(),
          password: form.password,
        });
      } catch {
        // The Kreddt session remains valid when optional Supabase auth is unavailable.
      }

      success("Login successful. Welcome back.");
      router.push(roleHomePath(result.user.role));
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not log you in";
      setFormError(message);
      presentError(error, "Could not log you in");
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
              id="identifier"
              label="Phone Number / Email Address"
              error={formError || undefined}
            >
              <input
                id="identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                required
                value={form.identifier}
                aria-invalid={Boolean(formError)}
                aria-describedby={formError ? "identifier-error" : undefined}
                className={authInputClassName}
                onChange={(event) => {
                  setForm({ ...form, identifier: event.target.value });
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
              disabled={loading || !form.identifier.trim() || !form.password}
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
