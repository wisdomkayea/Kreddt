import { createHash, randomBytes } from "node:crypto";
import { ApiError } from "@/lib/api-response";
import { hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const RESET_TOKEN_TTL_MINUTES = 30;
const RESET_REQUEST_COOLDOWN_MS = 60_000;

type EmailConfiguration = {
  apiKey: string;
  from: string;
  appBaseUrl: string;
};

function hashResetToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function getEmailConfiguration(): EmailConfiguration {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const appBaseUrl = process.env.APP_BASE_URL?.replace(/\/+$/, "");

  if (!apiKey || !from || !appBaseUrl) {
    throw new ApiError(
      "Password reset email is not configured. Please contact support.",
      503,
    );
  }

  let baseUrl: URL;
  try {
    baseUrl = new URL(appBaseUrl);
  } catch {
    throw new ApiError("Password reset email is not configured correctly.", 503);
  }
  if (
    baseUrl.protocol !== "https:" &&
    baseUrl.hostname !== "localhost" &&
    baseUrl.hostname !== "127.0.0.1"
  ) {
    throw new ApiError("Password reset email is not configured correctly.", 503);
  }

  return { apiKey, from, appBaseUrl };
}

async function sendResetEmail(
  email: string,
  token: string,
  config: EmailConfiguration,
) {
  const resetUrl = `${config.appBaseUrl}/reset-password?token=${encodeURIComponent(token)}`;
  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: config.from,
        to: [email],
        subject: "Reset your Kreddt password",
        text: `Use this link to reset your Kreddt password: ${resetUrl}\n\nThis link expires in ${RESET_TOKEN_TTL_MINUTES} minutes. If you did not request a reset, you can ignore this email.`,
      }),
    });
  } catch {
    throw new ApiError("Could not send the reset email. Please try again later.", 502);
  }

  if (!response.ok) {
    throw new ApiError("Could not send the reset email. Please try again later.", 502);
  }
}

export async function requestPasswordReset(emailInput: string) {
  const emailConfiguration = getEmailConfiguration();
  const email = emailInput.trim().toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true },
  });
  if (!user) return;

  const existing = await prisma.passwordResetToken.findUnique({
    where: { userId: user.id },
    select: { createdAt: true },
  });
  if (
    existing &&
    Date.now() - existing.createdAt.getTime() < RESET_REQUEST_COOLDOWN_MS
  ) {
    return;
  }

  const token = randomBytes(32).toString("hex");
  const tokenHash = hashResetToken(token);
  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + RESET_TOKEN_TTL_MINUTES * 60_000,
  );

  await prisma.passwordResetToken.upsert({
    where: { userId: user.id },
    create: { userId: user.id, tokenHash, expiresAt },
    update: { tokenHash, expiresAt, usedAt: null, createdAt: now },
  });

  try {
    await sendResetEmail(user.email, token, emailConfiguration);
  } catch (error) {
    await prisma.passwordResetToken.deleteMany({
      where: { userId: user.id, tokenHash },
    });
    throw error;
  }
}

export async function resetPassword(token: string, password: string) {
  const tokenHash = hashResetToken(token);
  const resetToken = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    select: { userId: true },
  });
  if (!resetToken) {
    throw new ApiError("This reset link is invalid or has expired", 400);
  }

  const now = new Date();
  const passwordHash = await hashPassword(password);
  await prisma.$transaction(async (transaction) => {
    const claimed = await transaction.passwordResetToken.updateMany({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: { gt: now },
      },
      data: { usedAt: now },
    });
    if (claimed.count !== 1) {
      throw new ApiError("This reset link is invalid or has expired", 400);
    }

    await transaction.user.update({
      where: { id: resetToken.userId },
      data: { passwordHash, passwordChangedAt: now },
    });
  });
}
