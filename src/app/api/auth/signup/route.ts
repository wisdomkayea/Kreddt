import { ApiError, withAuthErrorHandling, ok } from "@/lib/api-response";
import { signupSchema } from "@/lib/validation/auth";
import { createClient } from "@/lib/server";
import { prisma } from "@/lib/prisma";
import { getAuthErrorMessage } from "@/lib/auth-errors";
import { getAuthRedirectSiteUrl } from "@/lib/site-url";

export const POST = withAuthErrorHandling(async (req: Request) => {
  const body = await req.json();
  const parsedInput = signupSchema.safeParse(body);
  if (!parsedInput.success) {
    throw new ApiError(
      parsedInput.error.issues[0]?.message ?? "Check your account details.",
      422,
    );
  }
  const input = parsedInput.data;
  const email = input.email.trim().toLowerCase();
  const phone = input.phone?.trim() || null;

  const existingEmail = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true, role: true, supabaseUserId: true },
  });
  if (existingEmail?.supabaseUserId) {
    throw new ApiError(
      "An account with this email already exists. Try signing in instead.",
      409,
    );
  }
  if (existingEmail && existingEmail.role !== input.role) {
    throw new ApiError(
      "This email is already linked to a different Kreddt account type.",
      409,
    );
  }
  if (phone) {
    const existingPhone = await prisma.user.findFirst({
      where: {
        phone,
        ...(existingEmail ? { id: { not: existingEmail.id } } : {}),
      },
    });
    if (existingPhone) {
      throw new ApiError("An account with this phone number already exists.", 409);
    }
  }

  const siteUrl = getAuthRedirectSiteUrl(req.url);
  const emailRedirectTo = new URL("/auth/callback", siteUrl);
  emailRedirectTo.searchParams.set(
    "next",
    input.role === "VENDOR"
      ? "/signup?step=business"
      : "/dashboards/customer-dashboard/dashboard",
  );
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: input.password,
    options: {
      emailRedirectTo: emailRedirectTo.toString(),
      data: { name: input.name.trim(), phone },
    },
  });

  if (error) {
    throw new ApiError(getAuthErrorMessage(error, "sign-up"), error.status || 400);
  }
  if (!data.user) {
    throw new ApiError("Could not create your account. Please try again.", 502);
  }
  if (data.user.identities?.length === 0) {
    throw new ApiError(
      "An account with this email already exists. Try signing in instead.",
      409,
    );
  }

  const user = existingEmail
    ? await prisma.user.update({
        where: { id: existingEmail.id },
        data: {
          supabaseUserId: data.user.id,
          name: input.name.trim(),
          email,
          phone,
        },
        select: { id: true, role: true },
      })
    : await prisma.user.create({
        data: {
          supabaseUserId: data.user.id,
          name: input.name.trim(),
          email,
          phone,
          role: input.role,
        },
        select: { id: true, role: true },
      });

  return ok(
    {
      user,
      requiresEmailVerification: !data.user.email_confirmed_at,
    },
    201,
  );
});
