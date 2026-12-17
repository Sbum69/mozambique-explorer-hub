/** Proof that a business is real (migration 0084): registration form and admin panel. */
export const BUSINESS_PROOF_TXT = {
  pt: {
    title: "Prova de que és um negócio",
    intro: "Para aprovarmos o negócio, envia pelo menos um documento.",
    trackFormal: "Negócio registado",
    trackCommunity: "Negócio comunitário informal",
    formalHint: "Alvará ou licença, certidão de registo comercial ou NUIT.",
    communityHint:
      "Carta da associação ou do líder comunitário, mais pelo menos uma fotografia do local.",
    docKind: "Tipo de documento",
    file: "Ficheiro (imagem ou PDF, até 5 MB)",
    photos: "Fotografias do local (imagens, até 5 MB cada)",
    privacy:
      "Privacidade: estes documentos só são vistos pela administração do Rovuma GO e servem apenas para verificar o negócio. Não aparecem no perfil público.",
    kinds: {
      license: "Alvará / licença de atividade",
      commercial_registry: "Certidão de registo comercial",
      nuit: "NUIT",
      association_letter: "Carta da associação",
      community_leader_letter: "Carta do líder comunitário",
      site_photo: "Fotografia do local",
    },
    errors: {
      PROOF_REQUIRED: "Envia pelo menos um documento: alvará/licença, registo comercial ou NUIT.",
      LETTER_REQUIRED: "Envia a carta da associação ou do líder comunitário.",
      PHOTO_REQUIRED: "Envia pelo menos uma fotografia do local.",
      FILE_TOO_BIG: "Cada ficheiro pode ter até 5 MB.",
      FILE_TYPE: "Só imagens (JPEG, PNG, WebP, HEIC) ou PDF; as fotografias têm de ser imagens.",
    },
    sent: (n: number) =>
      n === 1
        ? "1 documento enviado para verificação."
        : `${n} documentos enviados para verificação.`,
    unavailable:
      "Provas indisponíveis: o envio de documentos ainda não está ativo. O negócio ficou registado e pendente; a equipa vai contactar-te para a verificação.",
    failed:
      "O negócio ficou registado, mas não foi possível enviar os documentos. Contacta o suporte (menu, Suporte) para os enviares.",
    // Admin
    adminTitle: "Provas do negócio",
    adminShow: "Ver provas",
    adminHide: "Esconder provas",
    adminNone: "Este negócio não enviou provas.",
    adminUnavailable: "Provas indisponíveis nesta base de dados (tabela ou bucket em falta).",
    adminLoadError: "Não foi possível carregar as provas.",
    adminOpen: "Abrir (link de 60 s)",
    adminApprove: "Aprovar prova",
    adminReject: "Rejeitar prova",
    adminReason: "Motivo da rejeição (mín. 3 caracteres)",
    adminConfirmApprove: "Aprovar esta prova?",
    adminDone: "Decisão registada.",
    adminError: "Não foi possível registar a decisão.",
    status: { pending: "Pendente", approved: "Aprovada", rejected: "Rejeitada" },
  },
  en: {
    title: "Proof that you are a business",
    intro: "To approve the business, send at least one document.",
    trackFormal: "Registered business",
    trackCommunity: "Informal community business",
    formalHint: "Operating licence, commercial registry certificate or NUIT (tax number).",
    communityHint:
      "Letter from the association or the community leader, plus at least one photo of the place.",
    docKind: "Document type",
    file: "File (image or PDF, up to 5 MB)",
    photos: "Photos of the place (images, up to 5 MB each)",
    privacy:
      "Privacy: only the Rovuma GO administration sees these documents, and they are used only to verify the business. They never appear on the public profile.",
    kinds: {
      license: "Operating licence",
      commercial_registry: "Commercial registry certificate",
      nuit: "NUIT (tax number)",
      association_letter: "Letter from the association",
      community_leader_letter: "Letter from the community leader",
      site_photo: "Photo of the place",
    },
    errors: {
      PROOF_REQUIRED: "Send at least one document: licence, commercial registry or NUIT.",
      LETTER_REQUIRED: "Send the letter from the association or the community leader.",
      PHOTO_REQUIRED: "Send at least one photo of the place.",
      FILE_TOO_BIG: "Each file can be up to 5 MB.",
      FILE_TYPE: "Only images (JPEG, PNG, WebP, HEIC) or PDF; photos must be images.",
    },
    sent: (n: number) =>
      n === 1 ? "1 document sent for verification." : `${n} documents sent for verification.`,
    unavailable:
      "Proofs unavailable: document upload is not active yet. The business is registered and pending; the team will contact you to verify it.",
    failed:
      "The business is registered, but the documents could not be sent. Contact support (menu, Support) to send them.",
    adminTitle: "Business proofs",
    adminShow: "Show proofs",
    adminHide: "Hide proofs",
    adminNone: "This business sent no proofs.",
    adminUnavailable: "Proofs unavailable in this database (table or bucket missing).",
    adminLoadError: "Couldn't load the proofs.",
    adminOpen: "Open (60 s link)",
    adminApprove: "Approve proof",
    adminReject: "Reject proof",
    adminReason: "Rejection reason (min. 3 characters)",
    adminConfirmApprove: "Approve this proof?",
    adminDone: "Decision saved.",
    adminError: "Couldn't save the decision.",
    status: { pending: "Pending", approved: "Approved", rejected: "Rejected" },
  },
} as const;
