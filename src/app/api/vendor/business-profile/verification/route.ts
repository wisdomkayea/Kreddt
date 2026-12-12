import { NextResponse } from "next/server";
import { ApiError, ok, withErrorHandling } from "@/lib/api-response";
import { requireRole } from "@/lib/session";
import {
  getVendorVerificationDocument,
  submitVendorVerification,
} from "@/services/vendorBusinessService";

const MAX_DOCUMENT_BYTES = 4 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);

function hasExpectedSignature(mimeType: string, data: Buffer) {
  if (mimeType === "application/pdf") {
    return data.subarray(0, 5).toString("ascii") === "%PDF-";
  }
  if (mimeType === "image/png") {
    return data.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    );
  }
  return (
    mimeType === "image/jpeg" &&
    data.length >= 3 &&
    data[0] === 0xff &&
    data[1] === 0xd8 &&
    data[2] === 0xff
  );
}

export const POST = withErrorHandling(async (request: Request) => {
  const session = await requireRole("VENDOR");
  const formData = await request.formData();
  const registrationNumber = String(formData.get("registrationNumber") ?? "")
    .trim()
    .slice(0, 60);
  const document = formData.get("document");

  if (registrationNumber.length < 3) {
    throw new ApiError("Enter a valid CAC registration number", 422);
  }
  if (!(document instanceof File) || document.size === 0) {
    throw new ApiError("Upload your CAC registration document", 422);
  }
  if (document.size > MAX_DOCUMENT_BYTES) {
    throw new ApiError("The document must be 4 MB or smaller", 413);
  }
  if (!ALLOWED_MIME_TYPES.has(document.type)) {
    throw new ApiError("Upload a PDF, JPG, or PNG document", 415);
  }

  const data = Buffer.from(await document.arrayBuffer());
  if (!hasExpectedSignature(document.type, data)) {
    throw new ApiError("The uploaded file does not match its file type", 415);
  }

  const profile = await submitVendorVerification(session.sub, registrationNumber, {
    name: document.name.replace(/[^\w.-]/g, "_").slice(0, 120),
    type: document.type,
    data,
  });

  return ok({ profile });
});

export const GET = withErrorHandling(async () => {
  const session = await requireRole("VENDOR");
  const { data, fileName, mimeType } =
    await getVendorVerificationDocument(session.sub);
  const safeFileName = fileName.replace(/[^\w.-]/g, "_").slice(0, 120);
  return new NextResponse(data, {
    headers: {
      "Content-Type": mimeType,
      "Content-Disposition": `attachment; filename="${safeFileName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
