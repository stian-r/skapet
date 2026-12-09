/**
 * Godtar bare interne stier, så ?neste= ikke kan sende brukeren til et annet nettsted
 * etter innlogging. Alt annet gir `fallback`.
 */
export function safeRedirectPath(
  value: FormDataEntryValue | string | null | undefined,
  fallback = "/uke",
): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  if (value.includes("\\")) return fallback;
  return value;
}
