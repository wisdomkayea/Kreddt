import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/server";
import { getSession } from "@/lib/session";
import { roleHomePath } from "@/lib/role-routes";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (!code) {
    return noStoreRedirect(new URL("/login?error=confirmation", request.url));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return noStoreRedirect(new URL("/login?error=confirmation", request.url));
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
    request.nextUrl.searchParams.get("next") === "/reset-password"
      ? "/reset-password"
      : session.role === "VENDOR"
        ? "/signup?step=business"
        : roleHomePath(session.role);

  return noStoreRedirect(new URL(next, request.url));
}

function noStoreRedirect(url: URL) {
  const response = NextResponse.redirect(url);
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Expires", "0");
  response.headers.set("Pragma", "no-cache");
  return response;
}
