import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(100),
  email: z.string().trim().email("Enter a valid email").max(254),
  phone: z.string().trim().min(7).max(20).optional(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
  role: z.enum(["VENDOR", "CUSTOMER"])
});

export const passwordResetRequestSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(254),
});

export const passwordResetSchema = z.object({
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export type SignupInput = z.infer<typeof signupSchema>;
