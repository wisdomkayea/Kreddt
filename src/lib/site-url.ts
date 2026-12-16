import { ApiError } from "@/lib/api-response";

export function getAuthRedirectSiteUrl(requestUrl: string) {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const siteUrl =
    configuredUrl ||
    (process.env.NODE_ENV === "production"
      ? "https://kreddt.com"
      : new URL(requestUrl).origin);

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(siteUrl);
  } catch {
    throw new ApiError(
      "Auth email redirects are misconfigured. Set NEXT_PUBLIC_SITE_URL to the canonical site URL.",
      503,
    );
  }

  if (
    process.env.NODE_ENV === "production" &&
    parsedUrl.origin !== "https://kreddt.com"
  ) {
    throw new ApiError(
      "Auth email redirects are misconfigured. Set NEXT_PUBLIC_SITE_URL to https://kreddt.com.",
      503,
    );
  }

  return parsedUrl.origin;
}
