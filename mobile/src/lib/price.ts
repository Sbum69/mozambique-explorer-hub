type Lang = "pt" | "en";

/** Price of an activity: "Grátis"/"Free" when it is 0, otherwise "1 500 MZN" in the app language. */
export function formatPrice(mzn: number, lang: Lang): string {
  if (mzn === 0) return lang === "pt" ? "Grátis" : "Free";
  return `${mzn.toLocaleString(lang === "pt" ? "pt-PT" : "en-GB")} MZN`;
}
