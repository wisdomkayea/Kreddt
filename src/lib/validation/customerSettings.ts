import { z } from "zod";

const avatarDataUrlSchema = z
  .string()
  .max(7_000_000, "Profile photo must be 5 MB or smaller")
  .regex(
    /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/,
    "Choose a PNG, JPEG, or WebP image",
  )
  .nullable();

export const customerProfileSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(60),
  lastName: z.string().trim().max(60),
  phone: z
    .string()
    .trim()
    .max(20)
    .refine((value) => !value || /^[+0-9() .-]{7,20}$/.test(value), {
      message: "Enter a valid phone number",
    }),
  avatarUrl: avatarDataUrlSchema,
});

export const customerPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: z
      .string()
      .min(8, "Use at least 8 characters")
      .max(128)
      .regex(/[A-Z]/, "Include at least one uppercase letter")
      .regex(/[0-9]/, "Include at least one number")
      .regex(/[^A-Za-z0-9]/, "Include at least one special character"),
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .refine((value) => value.newPassword !== value.currentPassword, {
    message: "Choose a password you have not used for this account",
    path: ["newPassword"],
  });
