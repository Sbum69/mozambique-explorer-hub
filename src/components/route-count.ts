import type { Lang } from "@/contexts/LanguageContext";

const units = {
  day: { pt: ["dia", "dias"], en: ["day", "days"] },
  stop: { pt: ["paragem", "paragens"], en: ["stop", "stops"] },
  planned: { pt: ["dia planeado", "dias planeados"], en: ["planned day", "planned days"] },
};

export function routeCount(lang: Lang, count: number, unit: keyof typeof units) {
  return `${count} ${units[unit][lang][count === 1 ? 0 : 1]}`;
}
