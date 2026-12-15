import type { SessionUser as SessionPayload } from "@/types";
import { ApiError } from "./api-response";
import { createClient as createSupabaseClient } from "./server";
import { prisma } from "./prisma";

export async function getSession(): Promise<SessionPayload | null> {
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.auth.getUser();
  if (error && (error.status === 0 || (error.status && error.status >= 500))) {
    throw new ApiError("Could not verify your session. Please try again.", 503);
  }
  if (!data.user) return null;

  const profile = await prisma.user.findUnique({
    where: { supabaseUserId: data.user.id },
    select: { id: true, email: true, name: true, role: true },
  });
  if (!profile) return null;

  return {
    sub: profile.id,
    email: profile.email,
    role: profile.role,
    name: profile.name,
  };
}

/** Requires a valid session; throws a 401 ApiError otherwise. */
export async function requireSession(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) throw new ApiError("Authentication required", 401);
  return session;
}

/** Requires a valid session AND one of the allowed roles; throws 403 otherwise. */
export async function requireRole(...roles: SessionPayload["role"][]): Promise<SessionPayload> {
  const session = await requireSession();
  if (!roles.includes(session.role)) {
    throw new ApiError(`This action requires role: ${roles.join(" or ")}`, 403);
  }
  return session;
}
