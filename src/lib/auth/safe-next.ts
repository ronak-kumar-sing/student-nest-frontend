// A placeholder origin. A safe `next` value must still be on it after parsing.
const BASE_ORIGIN = "https://student-nest.invalid";

/**
 * Returns `next` when it is a path on this site, otherwise `fallback`.
 * The value comes from the URL, so anyone can put anything in it.
 */
export function safeNextPath(
  next: string | null | undefined,
  fallback = "/rooms"
): string {
  if (!next || typeof next !== "string") {
    return fallback;
  }
  const trimmed = next.trim();
  // Browsers drop tabs and newlines and read "\" as "/", so "/\t/evil.com" and
  // "/\evil.com" both leave the site. Reject those characters outright.
  if (!trimmed.startsWith("/") || /[\u0000-\u001F\u007F\\]/.test(trimmed)) {
    return fallback;
  }
  // Disallow protocol schemes
  if (trimmed.includes(":") || trimmed.toLowerCase().includes("javascript")) {
    return fallback;
  }
  const url = new URL(trimmed, BASE_ORIGIN);
  // "//host" and dot segments such as "/.//host" resolve to another site.
  if (url.origin !== BASE_ORIGIN || url.pathname.startsWith("//")) {
    return fallback;
  }
  return trimmed;
}

export const safeNext = safeNextPath;
