import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/server";
import { getSession } from "@/lib/session";
import { roleHomePath } from "@/lib/role-routes";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const otpType = searchParams.get("type");
  const isPasswordRecovery =
    searchParams.get("next") === "/reset-password" || otpType === "recovery";

  if (!code && !(tokenHash && isSupportedOtpType(otpType))) {
    return authErrorRedirect(request, isPasswordRecovery);
  }

  const supabase = await createClient();
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return authErrorRedirect(request, isPasswordRecovery);
  } else if (tokenHash && isSupportedOtpType(otpType)) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: otpType,
    });
    if (error) return authErrorRedirect(request, isPasswordRecovery);
  } else {
    return authErrorRedirect(request, isPasswordRecovery);
  }

  if (isPasswordRecovery) {
    return noStoreRedirect(new URL("/reset-password", request.url));
  }

  const session = await getSession();
  if (!session) {
    const { error: signOutError } = await supabase.auth.signOut({
      scope: "local",
    });
    if (signOutError) {
      console.error("[auth_callback_signout_error]", signOutError);
    }
    return noStoreRedirect(new URL("/login?error=profile", request.url));
  }

  const next =
    searchParams.get("next") === "/email-verified"
      ? "/email-verified"
      : session.role === "VENDOR"
        ? "/signup?step=business"
        : roleHomePath(session.role);

  return noStoreRedirect(new URL(next, request.url));
}

function isSupportedOtpType(type: string | null): type is "email" | "recovery" {
  return type === "email" || type === "recovery";
}

function authErrorRedirect(request: NextRequest, isPasswordRecovery: boolean) {
  const path = isPasswordRecovery
    ? "/reset-password?error=link"
    : "/login?error=confirmation";
  return noStoreRedirect(new URL(path, request.url));
}

function noStoreRedirect(url: URL) {
  const response = NextResponse.redirect(url);
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Expires", "0");
  response.headers.set("Pragma", "no-cache");
  return response;
}
