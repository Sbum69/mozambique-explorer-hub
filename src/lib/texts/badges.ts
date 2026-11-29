/** Badges and games by province (Bloco D): games page, dashboard and profile. */
export const BADGES_TXT = {
  pt: {
    myBadges: "Os meus selos",
    seeAll: "Ver todos",
    count: (have: number, total: number) => `${have} de ${total}`,
    loadError: "Não foi possível carregar os selos.",
    retry: "Tentar novamente",
    none: "Ainda não tens selos. Conclui jogos e roteiros para os ganhar; cada selo mostra o que falta.",
    noneOnGames:
      "Ainda não ganhaste selos. Cada selo abaixo mostra o que falta, a partir do teu progresso real.",
    byProvince: "Jogos por província",
    loading: "A carregar…",
    provincesError: "Não foi possível carregar as províncias.",
    noProvinceGames: "Ainda não há jogos ligados a uma província.",
    passport: (province: string) => `Passaporte de ${province}`,
    officialRoutes: "Roteiros oficiais",
    nationwide: "Jogos em todo o país",
    nationwideNote:
      "Estes jogos não estão ligados a uma província: podes fazê-los em qualquer lugar.",
    status: {
      completed: "Concluído",
      in_progress: "Em progresso",
      available: "Por fazer",
      locked: "Bloqueado",
    },
  },
  en: {
    myBadges: "My badges",
    seeAll: "See all",
    count: (have: number, total: number) => `${have} of ${total}`,
    loadError: "Couldn't load the badges.",
    retry: "Try again",
    none: "No badges yet. Finish games and itineraries to earn them; each badge shows what is missing.",
    noneOnGames:
      "You haven't earned any badges yet. Each badge below shows what is missing, from your real progress.",
    byProvince: "Games by province",
    loading: "Loading…",
    provincesError: "Couldn't load the provinces.",
    noProvinceGames: "No games are linked to a province yet.",
    passport: (province: string) => `${province} passport`,
    officialRoutes: "Official itineraries",
    nationwide: "Games anywhere in the country",
    nationwideNote: "These games are not linked to a province: you can play them anywhere.",
    status: {
      completed: "Completed",
      in_progress: "In progress",
      available: "To do",
      locked: "Locked",
    },
  },
} as const;
