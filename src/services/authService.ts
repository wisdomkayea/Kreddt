import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword, signSession } from "@/lib/auth";
import { ApiError } from "@/lib/api-response";
import { SignupInput, LoginInput } from "@/lib/validation/auth";

export async function signup(input: SignupInput) {
  const email = input.email.trim().toLowerCase();
  const phone = input.phone?.trim();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new ApiError("An account with this email already exists", 409);
  }

  if (phone) {
    const existingPhone = await prisma.user.findFirst({ where: { phone } });
    if (existingPhone) {
      throw new ApiError("An account with this phone number already exists", 409);
    }
  }

  const passwordHash = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email,
      phone,
      passwordHash,
      role: input.role
    }
  });

  const token = await signSession({
    sub: user.id,
    email: user.email,
    role: user.role,
    name: user.name
  });

  return { token, user: sanitize(user) };
}

export async function login(input: LoginInput) {
  const identifier = input.email.trim();
  const emailIdentifier = identifier.includes("@");
  let user = emailIdentifier
    ? await prisma.user.findUnique({ where: { email: identifier.toLowerCase() } })
    : null;

  if (!user) {
    const matches = await prisma.user.findMany({
      where: { phone: identifier },
      take: 2,
    });
    user = matches.length === 1 ? matches[0] : null;
  }

  if (!user) {
    throw new ApiError("Invalid email or password", 401);
  }

  const validPassword = await verifyPassword(input.password, user.passwordHash);
  if (!validPassword) {
    throw new ApiError("Invalid email or password", 401);
  }

  const token = await signSession({
    sub: user.id,
    email: user.email,
    role: user.role,
    name: user.name
  });

  return { token, user: sanitize(user) };
}

function sanitize(user: { id: string; name: string; email: string; role: string; createdAt: Date }) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt
  };
}
