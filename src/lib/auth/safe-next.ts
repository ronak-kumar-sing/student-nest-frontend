export function safeNextPath(
  next: string | null | undefined,
  fallback = "/rooms"
): string {
  if (!next || typeof next !== "string") {
    return fallback;
  }
  const trimmed = next.trim();
  // Must start with single slash, not double slash or slash backslash
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }
  // Disallow protocol schemes
  if (trimmed.includes(":") || trimmed.toLowerCase().includes("javascript")) {
    return fallback;
  }
  return trimmed;
}

export const safeNext = safeNextPath;
