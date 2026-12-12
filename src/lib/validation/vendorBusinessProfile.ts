import { z } from "zod";

export const vendorBusinessProfileSchema = z.object({
  registeredName: z.string().trim().min(2).max(160),
  entityType: z.enum(["OWNER", "PARTNERSHIP", "LIMITED_LIABILITY", "OTHER"]),
  description: z.string().trim().min(10).max(2000),
  phoneLine: z.string().trim().min(7).max(20),
});

export type VendorBusinessProfileInput = z.infer<
  typeof vendorBusinessProfileSchema
>;
