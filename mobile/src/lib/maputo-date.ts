/**
 * Today's date in Mozambique (YYYY-MM-DD), the reference for reward validity.
 * In its own module so pages that only need the date (the games) do not load the reward form
 * validators (zod) with src/lib/rewards.ts.
 */
export function maputoToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Maputo" }).format(now);
}

/** "2026-12-31" → "31 de dezembro de 2026" / "31 December 2026" (no time-zone shift). */
export function formatDay(ymd: string, lang: "pt" | "en"): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(lang === "pt" ? "pt-PT" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** The last valid day has passed (in Mozambique time). */
export function isPastDay(ymd: string | null | undefined, today = maputoToday()): boolean {
  return !!ymd && ymd < today;
}
