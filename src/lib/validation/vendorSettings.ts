import { z } from "zod";

export const vendorProfileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(100),
  phone: z
    .string()
    .trim()
    .max(20)
    .refine((value) => !value || /^[+0-9() .-]{7,20}$/.test(value), {
      message: "Enter a valid phone number",
    }),
});
