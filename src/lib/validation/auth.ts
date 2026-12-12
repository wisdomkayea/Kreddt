import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().min(2, "Name is too short").max(100),
  email: z.string().email("Enter a valid email"),
  phone: z.string().trim().min(7).max(20).optional(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(["VENDOR", "CUSTOMER"])
});

export const loginSchema = z.object({
  email: z.string().trim().min(1, "Enter your email or phone number").max(254),
  password: z.string().min(1, "Password is required")
}).refine(
  ({ email }) =>
    z.string().email().safeParse(email).success ||
    /^\+?[\d\s().-]{7,20}$/.test(email),
  {
    message: "Enter a valid email address or phone number",
    path: ["email"],
  },
);

export const passwordResetRequestSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(254),
});

export const passwordResetSchema = z.object({
  token: z.string().min(32).max(128),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
