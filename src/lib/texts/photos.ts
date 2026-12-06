/** PHOTOS_TXT (see src/lib/page-texts.ts). Both languages must have the same keys. */

export const PHOTOS_TXT = {
  pt: {
    provinceImage: "Imagem da província",
    creditsTitle: "Créditos das fotografias",
    creditsIntro:
      "As fotografias abaixo vêm do Wikimedia Commons, com licença livre. Foram recortadas e redimensionadas para a aplicação; as adaptações de fotos CC BY-SA ficam com a mesma licença.",
    shows: "O que mostra",
    author: "Autor",
    license: "Licença",
    source: "Origem",
    sourceLink: "Ver no Wikimedia Commons",
    noPhoto:
      "Sem fotografia, por não haver uma foto livre fiel: Azagaia e José Craveirinha (Cultura e História). Os negócios sem foto mostram um marcador com a inicial e a categoria.",
    credits: "Créditos das fotografias",
    back: "Voltar",
    businessPhotosTitle: "Fotografias de negócios e recompensas",
    businessPhotosBody: (email: string) =>
      `As fotografias dos negócios e das recompensas são enviadas pelos próprios negócios, que garantem ter direito a usá-las. Para pedir a remoção de uma fotografia, escreve para ${email}.`,
  },
  en: {
    provinceImage: "Province image",
    creditsTitle: "Photo credits",
    creditsIntro:
      "The photos below come from Wikimedia Commons under a free licence. They were cropped and resized for the app; adaptations of CC BY-SA photos keep the same licence.",
    shows: "What it shows",
    author: "Author",
    license: "Licence",
    source: "Source",
    sourceLink: "View on Wikimedia Commons",
    noPhoto:
      "No photo where there is no faithful free photo: two Culture & History topics (Azagaia and the poet Craveirinha). Businesses without a photo show a marker with their initial and category.",
    credits: "Photo credits",
    back: "Back",
    businessPhotosTitle: "Business and reward photos",
    businessPhotosBody: (email: string) =>
      `Business and reward photos are sent by the businesses themselves, who guarantee they have the right to use them. To ask for a photo to be removed, write to ${email}.`,
  },
} as const;

/** LEGAL-1 — Terms, Privacy Policy, acceptance prompt and the legal footer. */
