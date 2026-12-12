import Link from "next/link";
import Image from "next/image";
import KreddtIcon from "../../../assets/icons/Kreddt-icon.svg";

export function AuthFrame({
  children,
  badge,
}: {
  children: React.ReactNode;
  badge?: string;
}) {
  return (
    <div className="min-h-screen bg-auth-background text-auth-ink">
      <header className="flex h-[60px] items-center justify-center border-b border-auth-border bg-background">
        <Link
          href="/"
          aria-label="Kreddt home"
          className="inline-flex items-center gap-2 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <Image
            src={KreddtIcon}
            alt=""
            aria-hidden="true"
            className="h-5 w-auto"
          />
          <span className="font-heading text-xl font-medium text-primary-strong">
            Kreddt
          </span>
          {badge && (
            <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700">
              {badge}
            </span>
          )}
        </Link>
      </header>
      <main className="mx-auto flex min-h-[calc(100vh-60px)] w-full flex-col items-center justify-center px-4 py-10 sm:py-12">
        {children}
      </main>
    </div>
  );
}

export function AuthCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full rounded-xl bg-background px-6 py-7 shadow-[0_2px_0_rgba(180,90,60,0.08)] sm:px-7">
      {children}
    </div>
  );
}

export function AuthField({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-medium text-auth-ink"
      >
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-auth-error">
          {error}
        </p>
      )}
    </div>
  );
}

export const authInputClassName =
  "h-[42px] w-full rounded-md border border-auth-border bg-background px-3 text-sm text-auth-ink outline-none transition focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 placeholder:text-auth-muted aria-[invalid=true]:border-auth-error";

export const authPrimaryButtonClassName =
  "inline-flex min-h-[42px] w-full items-center justify-center rounded-md bg-auth-green px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:bg-auth-disabled disabled:text-primary-foreground";

export function AuthAccountPrompt({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <p className="mt-7 rounded-full bg-background px-5 py-3 text-center text-xs text-auth-muted shadow-sm">
      {children}
    </p>
  );
}
