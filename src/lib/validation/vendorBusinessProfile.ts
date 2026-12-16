import { z } from "zod";

export const vendorBusinessProfileSchema = z.object({
  businessName: z.string().trim().min(2).max(160),
  registeredName: z.string().trim().min(2).max(160),
  entityType: z.enum(["OWNER", "PARTNERSHIP", "LIMITED_LIABILITY", "OTHER"]),
  description: z.string().trim().min(10).max(2000),
  phoneLine: z.string().trim().min(7).max(20),
  tinNumber: z.string().trim().max(40).optional().default(""),
  social: z.string().trim().max(160).optional().default(""),
  website: z.string().trim().max(2048).optional().default(""),
  registrationNumber: z
    .string()
    .trim()
    .max(60)
    .nullable()
    .optional()
    .transform((value) => value || null),
});

export type VendorBusinessProfileInput = z.infer<
  typeof vendorBusinessProfileSchema
>;
