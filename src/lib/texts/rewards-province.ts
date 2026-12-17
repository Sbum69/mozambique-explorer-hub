/** Tourist rewards list: province filter and pickup place (Bloco F). */
export const REWARDS_PROVINCE_TXT = {
  pt: {
    province: "Província",
    all: "Todas as províncias",
    fromPrefs: "Predefinida pelas tuas preferências.",
    nationwide: "Em todo o país (Rovuma GO)",
    pickup: (address: string) => `Levantar em: ${address}`,
    pickupUnknown: "Local de levantamento: a combinar com o negócio.",
    emptyProvince: "Não há recompensas nesta província.",
    seeAll: "Ver todas as províncias",
  },
  en: {
    province: "Province",
    all: "All provinces",
    fromPrefs: "Set from your preferences.",
    nationwide: "Anywhere in the country (Rovuma GO)",
    pickup: (address: string) => `Pick up at: ${address}`,
    pickupUnknown: "Pickup place: to arrange with the business.",
    emptyProvince: "No rewards in this province.",
    seeAll: "See all provinces",
  },
} as const;
