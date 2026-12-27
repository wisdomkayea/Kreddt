import { z } from "zod";

const businessEntityTypeSchema = z.enum([
  "OWNER",
  "PARTNERSHIP",
  "LIMITED_LIABILITY",
  "OTHER",
]);

export const vendorBusinessProfileSchema = z.object({
  businessName: z.string().trim().min(2).max(160),
  registeredName: z.string().trim().min(2).max(160),
  entityType: businessEntityTypeSchema,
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

export const vendorBusinessProfilePatchSchema = z.object({
  businessName: z.string().trim().max(160).optional(),
  registeredName: z.string().trim().max(160).optional(),
  entityType: z
    .union([businessEntityTypeSchema, z.literal("")])
    .nullable()
    .transform((value) => (value === "" ? null : value))
    .optional(),
  description: z.string().trim().max(2000).optional(),
  phoneLine: z.string().trim().max(20).optional(),
  tinNumber: z
    .string()
    .trim()
    .max(40)
    .transform((value) => value || null)
    .optional(),
  social: z
    .string()
    .trim()
    .max(160)
    .transform((value) => value || null)
    .optional(),
  website: z
    .string()
    .trim()
    .max(2048)
    .transform((value) => value || null)
    .optional(),
  registrationNumber: z
    .string()
    .trim()
    .max(60)
    .nullable()
    .transform((value) => value || null)
    .optional(),
});

export type VendorBusinessProfileInput = z.infer<
  typeof vendorBusinessProfileSchema
>;
export type VendorBusinessProfilePatch = z.infer<
  typeof vendorBusinessProfilePatchSchema
>;
