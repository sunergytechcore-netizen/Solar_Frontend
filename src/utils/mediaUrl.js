// src/utils/mediaUrl.js
// Resolves Cloudinary URLs, legacy backend hostnames, and relative /uploads/ or /public/ paths.

export const BACKEND_BASE_URL = "https://solar-backend-2-r6k9.onrender.com";

const LEGACY_BACKEND_HOSTS = new Set([
  "backend.sunergytechsolar.com",
  "solar-backend-2-r6k9.onrender.com",
  "localhost",
  "127.0.0.1",
]);

export function resolveMediaUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return "";
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";

  if (trimmed.startsWith("data:") || trimmed.startsWith("blob:")) {
    return trimmed;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.hostname.includes("cloudinary.com")) {
        return trimmed;
      }
      if (LEGACY_BACKEND_HOSTS.has(parsed.hostname)) {
        const cleanPath = parsed.pathname.startsWith("/uploads/")
          ? `/public${parsed.pathname}`
          : parsed.pathname;
        return `${BACKEND_BASE_URL}${cleanPath}${parsed.search}${parsed.hash}`;
      }
      return trimmed;
    } catch {
      return trimmed;
    }
  }

  const normalized = trimmed.replace(/\\/g, "/").replace(/^\.\//, "");
  if (normalized.startsWith("/uploads/")) {
    return `${BACKEND_BASE_URL}/public${normalized}`;
  }
  if (normalized.startsWith("uploads/")) {
    return `${BACKEND_BASE_URL}/public/${normalized}`;
  }
  if (normalized.startsWith("/public/")) {
    return `${BACKEND_BASE_URL}${normalized}`;
  }
  if (normalized.startsWith("public/")) {
    return `${BACKEND_BASE_URL}/${normalized}`;
  }
  if (normalized.startsWith("/")) {
    return `${BACKEND_BASE_URL}${normalized}`;
  }
  return `${BACKEND_BASE_URL}/public/${normalized}`;
}
