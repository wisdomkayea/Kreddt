"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  CloudUpload,
  Eye,
  EyeOff,
  LockKeyhole,
  RefreshCw,
  Trash2,
} from "lucide-react";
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
import { roleHomePath } from "@/lib/role-routes";
import type { Role } from "@/types";

type SignupStep = "account" | "business" | "verification" | "complete";
type BusinessEntityType =
  | "OWNER"
  | "PARTNERSHIP"
  | "LIMITED_LIABILITY"
  | "OTHER";

type BusinessProfile = {
  businessName: string;
  registeredName: string;
  entityType: BusinessEntityType | null;
  description: string;
  phoneLine: string;
  tinNumber: string | null;
  social: string | null;
  website: string | null;
  registrationNumber?: string | null;
  documentFileName?: string | null;
  verificationStatus: "DRAFT" | "PENDING" | "APPROVED" | "REJECTED" | "SKIPPED";
  hasDocument?: boolean;
};

const EMPTY_BUSINESS_PROFILE = {
  businessName: "",
  registeredName: "",
  entityType: "" as BusinessEntityType | "",
  description: "",
  phoneLine: "",
  tinNumber: "",
  social: "",
  website: "",
};

const MAX_DOCUMENT_BYTES = 4 * 1024 * 1024;
const ACCEPTED_DOCUMENT_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);

const entityOptions: Array<{ value: BusinessEntityType; label: string }> = [
  { value: "OWNER", label: "Owner" },
  { value: "PARTNERSHIP", label: "Partnership" },
  { value: "LIMITED_LIABILITY", label: "Limited Liability (LTD/PLC)" },
  { value: "OTHER", label: "Other Registered Form" },
];

export default function SignupPage() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<SignupStep>("account");
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "" as "" | "VENDOR" | "CUSTOMER",
  });
  const [business, setBusiness] = useState(EMPTY_BUSINESS_PROFILE);
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [document, setDocument] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [verificationStatus, setVerificationStatus] =
    useState<BusinessProfile["verificationStatus"]>("DRAFT");
  const [accountCreated, setAccountCreated] = useState(false);
  const { success, error: notifyError, presentError } = useNotifier();

  useEffect(() => {
    const requestedStep = new URLSearchParams(window.location.search).get(
      "step",
    );
    if (
      requestedStep !== "business" &&
      requestedStep !== "verification" &&
      requestedStep !== "complete"
    ) {
      return;
    }

    setStep(requestedStep);
    void apiFetch<{ profile: BusinessProfile | null }>(
      "/api/vendor/business-profile",
    )
      .then(({ profile }) => {
        if (!profile) {
          setStep("business");
          return;
        }
        setBusiness({
          businessName: profile.businessName,
          registeredName: profile.registeredName,
          entityType: profile.entityType ?? "",
          description: profile.description,
          phoneLine: profile.phoneLine,
          tinNumber: profile.tinNumber ?? "",
          social: profile.social ?? "",
          website: profile.website ?? "",
        });
        setRegistrationNumber(profile.registrationNumber ?? "");
        setVerificationStatus(profile.verificationStatus);
      })
      .catch((error: unknown) => {
        if (
          error instanceof Error &&
          "status" in error &&
          error.status === 401
        ) {
          router.replace("/login");
          return;
        }
        setFormError(
          error instanceof Error
            ? error.message
            : "Could not load your saved business details.",
        );
      });
  }, [router]);

  function moveToStep(nextStep: SignupStep) {
    setFormError("");
    setStep(nextStep);
    const url = new URL(window.location.href);
    if (nextStep === "account") {
      url.searchParams.delete("step");
    } else {
      url.searchParams.set("step", nextStep);
    }
    window.history.replaceState({}, "", `${url.pathname}${url.search}`);
  }

  async function handleCreateAccount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    if (form.password.length < 8) {
      setFormError("Password must be at least 8 characters.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setFormError("Passwords do not match.");
      return;
    }
    if (!form.role) {
      setFormError("Choose whether you are a Kreddt Vendor or Kreddt Customer.");
      return;
    }

    setLoading(true);
    try {
      const result = await apiFetch<{
        user: { role: Role };
        requiresEmailVerification: boolean;
      }>(
        "/api/auth/signup",
        {
          method: "POST",
          body: JSON.stringify({
            name: form.name.trim(),
            phone: form.phone.trim(),
            email: form.email.trim(),
            password: form.password,
            role: form.role,
          }),
        },
      );

      if (result.requiresEmailVerification) {
        setAccountCreated(true);
        success("Account created. Check your email to verify your address.");
        return;
      }

      const { session } = await apiFetch<{ session: { role: Role } | null }>(
        "/api/auth/me",
      );
      if (!session) {
        throw new Error(
          "Your account was created, but its profile could not be loaded. Please contact support.",
        );
      }

      success("Account created successfully.");
      if (result.user.role === "VENDOR") {
        moveToStep("business");
        return;
      }
      router.push(roleHomePath(session.role));
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not create your account. Please try again.";
      setFormError(message);
      notifyError(message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveBusiness(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setFormError("");
    try {
      await apiFetch("/api/vendor/business-profile", {
        method: "PUT",
        body: JSON.stringify({ ...business, registrationNumber }),
      });
      moveToStep("verification");
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Could not save your business details.",
      );
      presentError(error, "Could not save business information");
    } finally {
      setLoading(false);
    }
  }

  function chooseDocument(file?: File) {
    setFileError("");
    if (!file) {
      setDocument(null);
      return;
    }
    if (!ACCEPTED_DOCUMENT_TYPES.has(file.type)) {
      setDocument(null);
      setFileError("Choose a PDF, JPG, or PNG file.");
      return;
    }
    if (file.size > MAX_DOCUMENT_BYTES) {
      setDocument(null);
      setFileError("The document must be 4 MB or smaller.");
      return;
    }
    setDocument(file);
  }

  async function handleSubmitVerification(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    if (!document) {
      setFileError("Upload your CAC registration document.");
      return;
    }

    setLoading(true);
    setFormError("");
    setFileError("");
    try {
      const formData = new FormData();
      formData.set("registrationNumber", registrationNumber.trim());
      formData.set("document", document);
      await apiFetch("/api/vendor/business-profile/verification", {
        method: "POST",
        body: formData,
      });
      setVerificationStatus("PENDING");
      moveToStep("complete");
    } catch (error) {
      setFileError(
        error instanceof Error
          ? error.message
          : "The document could not be uploaded. Try again.",
      );
      presentError(error, "Could not submit business verification");
    } finally {
      setLoading(false);
    }
  }

  async function handleSkipVerification() {
    setLoading(true);
    setFormError("");
    try {
      await apiFetch("/api/vendor/business-profile/skip", {
        method: "POST",
        body: JSON.stringify({}),
      });
      setVerificationStatus("SKIPPED");
      moveToStep("complete");
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Could not save your choice.",
      );
      presentError(error, "Could not skip verification");
    } finally {
      setLoading(false);
    }
  }

  function renderAccountStep() {
    return (
      <div className="w-full max-w-[348px]">
        <div className="mb-6 text-center">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Create Your Account
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-auth-muted">
            Set up your account in a few minutes. You can add your business
            details next.
          </p>
        </div>
        <AuthCard>
          <form onSubmit={handleCreateAccount} className="space-y-3.5">
            <AuthField id="name" label="Full Name">
              <input
                id="name"
                name="name"
                autoComplete="name"
                required
                minLength={2}
                value={form.name}
                className={authInputClassName}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
              />
            </AuthField>
            <AuthField id="phone" label="Phone Number">
              <input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                required
                minLength={7}
                maxLength={20}
                value={form.phone}
                className={authInputClassName}
                onChange={(event) =>
                  setForm({ ...form, phone: event.target.value })
                }
              />
            </AuthField>
            <AuthField id="email" label="Email Address">
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                className={authInputClassName}
                onChange={(event) =>
                  setForm({ ...form, email: event.target.value })
                }
              />
            </AuthField>
            <AuthField id="password" label="Password">
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={form.password}
                  className={`${authInputClassName} pr-11`}
                  onChange={(event) =>
                    setForm({ ...form, password: event.target.value })
                  }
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
                Use at least 8 characters (Strong Password)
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
                  value={form.confirmPassword}
                  aria-invalid={Boolean(formError)}
                  className={`${authInputClassName} pr-11`}
                  onChange={(event) =>
                    setForm({ ...form, confirmPassword: event.target.value })
                  }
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

            <fieldset>
              <legend className="mb-1.5 text-xs font-medium text-auth-ink">
                I am a...
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: "VENDOR", label: "Kreddt Vendor" },
                  { value: "CUSTOMER", label: "Kreddt Customer" },
                ].map((option) => (
                  <label
                    key={option.value}
                    className={`flex cursor-pointer items-center justify-center rounded-md border px-3 py-2 text-sm transition-colors focus-within:ring-2 focus-within:ring-primary/30 ${
                      form.role === option.value
                        ? "border-primary bg-primary/10 font-semibold text-primary-strong"
                        : "border-auth-border text-auth-muted hover:border-primary"
                    }`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={option.value}
                      checked={form.role === option.value}
                      required
                      onChange={() =>
                        setForm({
                          ...form,
                          role: option.value as "VENDOR" | "CUSTOMER",
                        })
                      }
                      className="sr-only"
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>

            {formError && (
              <p role="alert" className="text-xs text-auth-error">
                {formError}
              </p>
            )}
            <button
              type="submit"
              disabled={loading || !form.role}
              className={authPrimaryButtonClassName}
            >
              {loading ? "Creating account..." : "Next"}
            </button>
          </form>
        </AuthCard>
        <AuthAccountPrompt>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-primary-strong hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            Log in
          </Link>
        </AuthAccountPrompt>
      </div>
    );
  }

  function renderBusinessStep() {
    return (
      <div className="w-full max-w-[348px]">
        <div className="mb-6 text-center">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Tell us about your business
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-auth-muted">
            This helps us set up Kreddt the way your business works and
            calibrate underwriting limits.
          </p>
        </div>
        <AuthCard>
          <form onSubmit={handleSaveBusiness} className="space-y-5">
            <AuthField id="businessName" label="Business / Trading Name">
              <input
                id="businessName"
                required
                maxLength={160}
                value={business.businessName}
                className={authInputClassName}
                onChange={(event) =>
                  setBusiness({
                    ...business,
                    businessName: event.target.value,
                  })
                }
              />
            </AuthField>
            <AuthField
              id="registeredName"
              label="Registered Entity / Legal Name"
            >
              <input
                id="registeredName"
                required
                maxLength={160}
                value={business.registeredName}
                className={authInputClassName}
                onChange={(event) =>
                  setBusiness({
                    ...business,
                    registeredName: event.target.value,
                  })
                }
              />
            </AuthField>
            <AuthField id="entityType" label="Business Entity Type">
              <select
                id="entityType"
                required
                value={business.entityType}
                className={`${authInputClassName} appearance-auto`}
                onChange={(event) =>
                  setBusiness({
                    ...business,
                    entityType: event.target.value as BusinessEntityType,
                  })
                }
              >
                <option value="" disabled>
                  Select business type
                </option>
                {entityOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </AuthField>
            <AuthField id="description" label="Business Description">
              <textarea
                id="description"
                required
                minLength={10}
                maxLength={2000}
                rows={4}
                value={business.description}
                placeholder="Describe what your business does"
                className={`${authInputClassName} h-auto min-h-24 resize-y py-2.5`}
                onChange={(event) =>
                  setBusiness({
                    ...business,
                    description: event.target.value,
                  })
                }
              />
            </AuthField>
            <AuthField id="phoneLine" label="Business Phone Line">
              <input
                id="phoneLine"
                type="tel"
                required
                minLength={7}
                maxLength={20}
                value={business.phoneLine}
                className={authInputClassName}
                onChange={(event) =>
                  setBusiness({ ...business, phoneLine: event.target.value })
                }
              />
            </AuthField>
            <AuthField id="tinNumber" label="TIN Number (optional)">
              <input
                id="tinNumber"
                maxLength={40}
                value={business.tinNumber}
                className={authInputClassName}
                onChange={(event) =>
                  setBusiness({ ...business, tinNumber: event.target.value })
                }
              />
            </AuthField>
            {formError && (
              <p role="alert" className="text-xs text-auth-error">
                {formError}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className={authPrimaryButtonClassName}
            >
              {loading ? "Saving..." : "Next"}
            </button>
          </form>
        </AuthCard>
      </div>
    );
  }

  function renderVerificationStep() {
    return (
      <div className="w-full max-w-[348px]">
        <div className="mb-6 text-center">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Verify Your Business
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-auth-muted">
            Verified businesses build more trust with installment customers on
            Kreddt.
          </p>
        </div>

        <div className="mb-4 flex gap-3 bg-amber-100 px-4 py-3 text-xs leading-relaxed text-auth-muted">
          <LockKeyhole className="mt-0.5 size-4 shrink-0 text-primary-strong" />
          <p>
            Your CAC details help confirm that your business is registered.
            Your document is stored privately and only accessed for verification.
          </p>
        </div>

        <AuthCard>
          <form onSubmit={handleSubmitVerification} className="space-y-5">
            <AuthField
              id="registrationNumber"
              label="CAC Registration Number / RC Number"
            >
              <input
                id="registrationNumber"
                required
                minLength={3}
                maxLength={60}
                value={registrationNumber}
                className={authInputClassName}
                onChange={(event) =>
                  setRegistrationNumber(event.target.value)
                }
              />
            </AuthField>

            <div>
              <input
                ref={fileInput}
                id="document"
                type="file"
                accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
                className="sr-only"
                onChange={(event) => chooseDocument(event.target.files?.[0])}
              />
              {document ? (
                <div className="flex min-h-[148px] flex-col items-center justify-center rounded-xl border border-dashed border-primary bg-primary/5 px-4 py-5 text-center">
                  <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary-strong">
                    <CheckCircle2 className="size-5" aria-hidden="true" />
                  </span>
                  <p className="text-sm font-semibold text-auth-ink">
                    {document.name}
                  </p>
                  <p className="mt-1 text-xs text-auth-muted">
                    Ready to submit · {(document.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      chooseDocument(undefined);
                      if (fileInput.current) fileInput.current.value = "";
                    }}
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-auth-muted hover:text-auth-ink focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    Clear Upload
                  </button>
                </div>
              ) : (
                <label
                  htmlFor="document"
                  className="flex min-h-[148px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-auth-border bg-background px-4 py-5 text-center transition-colors hover:border-primary focus-within:ring-2 focus-within:ring-primary/30"
                >
                  <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-auth-background text-auth-muted">
                    <CloudUpload className="size-5" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-primary-strong">
                    Click to upload
                    <span className="font-normal text-auth-muted">
                      {" "}
                      or browse files
                    </span>
                  </span>
                  <span className="mt-1 text-xs text-auth-muted">
                    PDF, JPG, or PNG (max. 4 MB)
                  </span>
                </label>
              )}
              {fileError && (
                <p role="alert" className="mt-2 text-xs text-auth-error">
                  {fileError}
                </p>
              )}
            </div>

            {formError && (
              <p role="alert" className="text-xs text-auth-error">
                {formError}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className={authPrimaryButtonClassName}
            >
              {loading ? (
                <>
                  <RefreshCw className="size-4 animate-spin" aria-hidden="true" />
                  Uploading Document...
                </>
              ) : (
                "Submit for Verification"
              )}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={handleSkipVerification}
              className="inline-flex min-h-[42px] w-full items-center justify-center rounded-md border border-primary px-4 py-2.5 text-sm font-semibold text-primary-strong transition hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
            >
              Skip for Now
            </button>
            <p className="text-center text-xs leading-relaxed text-auth-muted">
              You can complete verification later from your account settings.
            </p>
          </form>
        </AuthCard>
      </div>
    );
  }

  function renderCompleteStep() {
    return (
      <div className="w-full max-w-[430px] text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/15 text-primary-strong">
          <CheckCircle2 className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-5 font-heading text-2xl font-semibold tracking-tight">
          Your Kreddt workspace is ready
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-auth-muted">
          Start adding your customers, products and payment plans to sell on
          installment with confidence.
        </p>

        <ul className="mx-auto mt-8 max-w-[330px] space-y-3 text-left text-sm">
          {[
            "Account created",
            "Business profile configured",
            "Business details and category saved",
            "Workspace tailored",
          ].map((item) => (
            <li key={item} className="flex items-center gap-2.5">
              <Check
                className="size-4 shrink-0 text-primary-strong"
                aria-hidden="true"
              />
              {item}
            </li>
          ))}
          <li className="flex items-center gap-2.5">
            {verificationStatus === "PENDING" ? (
              <RefreshCw
                className="size-4 shrink-0 text-amber-600"
                aria-hidden="true"
              />
            ) : verificationStatus === "APPROVED" ? (
              <CheckCircle2
                className="size-4 shrink-0 text-primary-strong"
                aria-hidden="true"
              />
            ) : (
              <AlertTriangle
                className="size-4 shrink-0 text-amber-600"
                aria-hidden="true"
              />
            )}
            <span>
              Business verification{" "}
              {verificationStatus === "PENDING"
                ? "pending review"
                : verificationStatus === "APPROVED"
                  ? "approved"
                  : verificationStatus === "REJECTED"
                    ? "requires an update"
                    : "not submitted"}
            </span>
          </li>
        </ul>

        <div className="mx-auto mt-6 flex max-w-[348px] items-center gap-2 bg-amber-100 px-4 py-3 text-left text-xs text-auth-muted">
          <LockKeyhole className="size-4 shrink-0 text-primary-strong" />
          {verificationStatus === "PENDING" || verificationStatus === "APPROVED"
            ? verificationStatus === "APPROVED"
              ? "Your business verification is approved."
              : "Account verification pending."
            : "You can complete business verification later from your account settings."}
        </div>

        <Link
          href={roleHomePath("VENDOR")}
          className={`${authPrimaryButtonClassName} mx-auto mt-8 max-w-[300px]`}
        >
          Go to Dashboard
        </Link>
        <button
          type="button"
          onClick={() => moveToStep("business")}
          className="mx-auto mt-5 inline-flex items-center gap-2 text-xs text-auth-muted hover:text-auth-ink focus-visible:outline-2 focus-visible:outline-ring"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to business information
        </button>
      </div>
    );
  }

  function renderEmailVerificationStep() {
    return (
      <div className="w-full max-w-[348px] text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary-strong">
          <CheckCircle2 className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-5 font-heading text-2xl font-semibold tracking-tight">
          Verify your email
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-auth-muted">
          We sent a verification link to{" "}
          <span className="font-medium text-auth-ink">{form.email}</span>.
          Confirm your email to finish creating your account and continue to
          your Kreddt {form.role === "VENDOR" ? "Vendor" : "Customer"} workspace.
        </p>
        <Link
          href="/login"
          className={`${authPrimaryButtonClassName} mt-8`}
        >
          Return to Sign In
        </Link>
      </div>
    );
  }

  return (
    <AuthFrame badge={form.role === "VENDOR" ? "Vendor" : undefined}>
      {accountCreated
        ? renderEmailVerificationStep()
        : step === "account"
          ? renderAccountStep()
          : step === "business"
            ? renderBusinessStep()
            : step === "verification"
              ? renderVerificationStep()
              : renderCompleteStep()}
    </AuthFrame>
  );
}
