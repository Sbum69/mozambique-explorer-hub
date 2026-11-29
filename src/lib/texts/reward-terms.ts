/**
 * Reward form help (cost in points, stock, deadline) and validity texts for businesses and
 * tourists. Point values come from docs/RECOMPENSAS.md (0029, 0031, 0066, 0081).
 */
export const REWARD_TERMS_TXT = {
  pt: {
    costHelp:
      "Pontos que o turista gasta para resgatar. Ele ganha pontos ao reservar, completar roteiros e jogos. Como referência, 100 pontos ≈ uma reserva paga concluída, ou 5 paragens de roteiro com fotografia de prova (20 cada). Um roteiro concluído dá 150. Máximo: 100 000.",
    stockHelp:
      "Vazio = ilimitado; se carregares códigos, o limite real passa a ser o número de códigos livres. Cada resgate desconta 1.",
    deadlineNotice:
      "As recompensas têm prazo definido por ti: depois da data «Válida até» deixam de poder ser resgatadas e os vouchers por usar deixam de ser aceites depois da data.",
    deadlineSuggest:
      "Sugestão: define a data «Válida até» para a recompensa não ficar aberta sem fim.",
    validUntil: (date: string) => `Válida até ${date}`,
    expired: "Expirada",
    expiredOn: (date: string) => `Expirou a ${date}.`,
    noDeadline: "Sem prazo definido",
  },
  en: {
    costHelp:
      "Points the tourist spends to redeem it. They earn points by booking, completing itineraries and games. As a reference, 100 points ≈ one completed paid booking, or 5 itinerary stops with a proof photo (20 each). A completed itinerary gives 150. Maximum: 100,000.",
    stockHelp:
      "Empty = unlimited; if you upload codes, the real limit becomes the number of free codes. Each redemption takes 1.",
    deadlineNotice:
      "Rewards have a deadline you set: after the “Valid until” date they can no longer be redeemed, and unused vouchers are no longer accepted after that date.",
    deadlineSuggest: "Tip: set the “Valid until” date so the reward doesn't stay open forever.",
    validUntil: (date: string) => `Valid until ${date}`,
    expired: "Expired",
    expiredOn: (date: string) => `Expired on ${date}.`,
    noDeadline: "No deadline set",
  },
} as const;
