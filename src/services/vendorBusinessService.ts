import { ApiError } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import type { VendorBusinessProfilePatch } from "@/lib/validation/vendorBusinessProfile";

export async function getVendorBusinessProfile(vendorId: string) {
  const profile = await prisma.vendorBusinessProfile.findUnique({
    where: { vendorId },
    select: {
      businessName: true,
      registeredName: true,
      entityType: true,
      description: true,
      phoneLine: true,
      tinNumber: true,
      social: true,
      website: true,
      registrationNumber: true,
      documentFileName: true,
      documentMimeType: true,
      verificationStatus: true,
      submittedAt: true,
    },
  });

  if (!profile) return null;

  return {
    ...profile,
    hasDocument: Boolean(profile.documentFileName),
    submittedAt: profile.submittedAt?.toISOString() ?? null,
  };
}

export async function saveVendorBusinessProfile(
  vendorId: string,
  input: VendorBusinessProfilePatch,
) {
  const existing = await prisma.vendorBusinessProfile.findUnique({
    where: { vendorId },
    select: {
      businessName: true,
      registeredName: true,
      entityType: true,
      description: true,
      phoneLine: true,
      tinNumber: true,
      registrationNumber: true,
    },
  });
  const verificationDetailsChanged =
    existing &&
    ((input.businessName !== undefined &&
      existing.businessName !== input.businessName) ||
      (input.registeredName !== undefined &&
        existing.registeredName !== input.registeredName) ||
      (input.entityType !== undefined &&
        existing.entityType !== input.entityType) ||
      (input.description !== undefined &&
        existing.description !== input.description) ||
      (input.phoneLine !== undefined &&
        existing.phoneLine !== input.phoneLine) ||
      (input.tinNumber !== undefined &&
        existing.tinNumber !== input.tinNumber) ||
      (input.registrationNumber !== undefined &&
        existing.registrationNumber !== input.registrationNumber));

  const profile = await prisma.vendorBusinessProfile.upsert({
    where: { vendorId },
    create: {
      vendorId,
      ...input,
    },
    update: {
      ...input,
      ...(verificationDetailsChanged
        ? {
            documentFileName: null,
            documentMimeType: null,
            documentData: null,
            verificationStatus: "DRAFT" as const,
            submittedAt: null,
          }
        : {}),
    },
  });

  return {
    businessName: profile.businessName,
    registeredName: profile.registeredName,
    entityType: profile.entityType,
    description: profile.description,
    phoneLine: profile.phoneLine,
    tinNumber: profile.tinNumber,
    social: profile.social,
    website: profile.website,
    registrationNumber: profile.registrationNumber,
    documentFileName: profile.documentFileName,
    hasDocument: Boolean(profile.documentFileName),
    verificationStatus: profile.verificationStatus,
    submittedAt: profile.submittedAt?.toISOString() ?? null,
  };
}

export async function skipVendorVerification(vendorId: string) {
  const profile = await prisma.vendorBusinessProfile.findUnique({
    where: { vendorId },
    select: { id: true },
  });
  if (!profile) {
    throw new ApiError("Save your business information before continuing", 400);
  }

  await prisma.vendorBusinessProfile.update({
    where: { vendorId },
    data: { verificationStatus: "SKIPPED" },
  });
}

export async function submitVendorVerification(
  vendorId: string,
  registrationNumber: string,
  file: {
    name: string;
    type: string;
    data: Buffer;
  },
) {
  const profile = await prisma.vendorBusinessProfile.findUnique({
    where: { vendorId },
    select: { id: true },
  });
  if (!profile) {
    throw new ApiError("Save your business information before submitting", 400);
  }

  const updated = await prisma.vendorBusinessProfile.update({
    where: { vendorId },
    data: {
      registrationNumber,
      documentFileName: file.name,
      documentMimeType: file.type,
      documentData: file.data,
      verificationStatus: "PENDING",
      submittedAt: new Date(),
    },
    select: { verificationStatus: true, submittedAt: true },
  });

  return {
    verificationStatus: updated.verificationStatus,
    submittedAt: updated.submittedAt?.toISOString() ?? null,
  };
}

export async function getVendorVerificationDocument(vendorId: string) {
  const profile = await prisma.vendorBusinessProfile.findUnique({
    where: { vendorId },
    select: {
      documentData: true,
      documentFileName: true,
      documentMimeType: true,
    },
  });
  if (!profile?.documentData || !profile.documentMimeType) {
    throw new ApiError("No verification document was uploaded", 404);
  }

  return {
    data: Buffer.from(profile.documentData),
    fileName: profile.documentFileName ?? "business-document",
    mimeType: profile.documentMimeType,
  };
}
