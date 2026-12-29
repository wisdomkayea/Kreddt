import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import {
  AuthFrame,
  authPrimaryButtonClassName,
} from "@/components/auth/AuthFrame";

export default function EmailVerifiedPage() {
  return (
    <AuthFrame>
      <div className="w-full max-w-[348px] text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary-strong">
          <CheckCircle2 className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-5 font-heading text-2xl font-semibold tracking-tight">
          Email verified
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-auth-muted">
          Your account is verified and ready to use. Continue to the Kreddt
          login page to get started.
        </p>
        <Link href="/login" className={`${authPrimaryButtonClassName} mt-8`}>
          Continue to login
        </Link>
      </div>
    </AuthFrame>
  );
}
