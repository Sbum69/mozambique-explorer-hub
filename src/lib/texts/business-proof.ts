/** Proof that a business is real (migration 0084): registration, business panel and admin. */
export const BUSINESS_PROOF_TXT = {
  pt: {
    title: "Prova de que o negócio existe",
    intro:
      "Envia um documento ou uma fotografia que mostre que o negócio existe. Só a administração vê.",
    docKind: "Tipo de prova",
    file: "Ficheiro (imagem ou PDF, até 5 MB; a fotografia tem de ser imagem)",
    kinds: {
      license: "Alvará / licença de atividade",
      commercial_registry: "Certidão de registo comercial",
      nuit: "NUIT",
      association_letter: "Carta da associação",
      community_leader_letter: "Carta do líder comunitário",
      site_photo: "Fotografia do local",
    },
    errors: {
      PROOF_REQUIRED: "Escolhe um documento ou uma fotografia do negócio.",
      FILE_TOO_BIG: "O ficheiro pode ter até 5 MB.",
      FILE_TYPE: "Só imagens (JPEG, PNG, WebP, HEIC) ou PDF; a fotografia tem de ser imagem.",
    },
    sent: (n: number) =>
      n === 1 ? "1 prova enviada para verificação." : `${n} provas enviadas para verificação.`,
    unavailable:
      "Provas indisponíveis: o envio ainda não está ativo. O negócio ficou registado e pendente; a equipa vai contactar-te para a verificação.",
    failed:
      "O negócio ficou registado, mas não foi possível enviar a prova. Podes enviá-la no painel do negócio.",
    // Business panel
    ownerTitle: "Provas do negócio",
    ownerNone: "Ainda não enviaste nenhuma prova. Sem prova, o negócio não pode ser aprovado.",
    ownerAllRejected:
      "Todas as provas enviadas foram rejeitadas. Envia outra para o negócio poder ser aprovado.",
    ownerLoading: "A carregar as provas…",
    ownerSend: "Enviar prova",
    ownerAnother: "Enviar outra prova",
    ownerSending: "A enviar…",
    ownerSent: "Prova enviada. A administração vai verificá-la.",
    ownerFailed: "Não foi possível enviar a prova. Tenta novamente.",
    ownerSentOn: "Enviada a",
    reasonLabel: "Motivo",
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
    adminProofRequired: "Este negócio ainda não enviou nenhuma prova",
    adminApproveBlocked:
      "Não se pode aprovar sem prova. Pede ao dono que envie um documento ou uma fotografia no painel do negócio.",
    status: { pending: "Pendente", approved: "Aprovada", rejected: "Rejeitada" },
  },
  en: {
    title: "Proof that the business exists",
    intro:
      "Send a document or a photo that shows the business exists. Only the administration sees it.",
    docKind: "Type of proof",
    file: "File (image or PDF, up to 5 MB; the photo must be an image)",
    kinds: {
      license: "Operating licence",
      commercial_registry: "Commercial registry certificate",
      nuit: "NUIT (tax number)",
      association_letter: "Letter from the association",
      community_leader_letter: "Letter from the community leader",
      site_photo: "Photo of the place",
    },
    errors: {
      PROOF_REQUIRED: "Choose a document or a photo of the business.",
      FILE_TOO_BIG: "The file can be up to 5 MB.",
      FILE_TYPE: "Only images (JPEG, PNG, WebP, HEIC) or PDF; the photo must be an image.",
    },
    sent: (n: number) =>
      n === 1 ? "1 proof sent for verification." : `${n} proofs sent for verification.`,
    unavailable:
      "Proofs unavailable: sending is not active yet. The business is registered and pending; the team will contact you to verify it.",
    failed:
      "The business is registered, but the proof could not be sent. You can send it from the business panel.",
    ownerTitle: "Business proofs",
    ownerNone: "You haven't sent any proof yet. Without one, the business can't be approved.",
    ownerAllRejected:
      "Every proof you sent was rejected. Send another one so the business can be approved.",
    ownerLoading: "Loading proofs…",
    ownerSend: "Send proof",
    ownerAnother: "Send another proof",
    ownerSending: "Sending…",
    ownerSent: "Proof sent. The administration will check it.",
    ownerFailed: "Couldn't send the proof. Please try again.",
    ownerSentOn: "Sent on",
    reasonLabel: "Reason",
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
    adminProofRequired: "This business hasn't sent any proof yet",
    adminApproveBlocked:
      "It can't be approved without proof. Ask the owner to send a document or a photo from the business panel.",
    status: { pending: "Pending", approved: "Approved", rejected: "Rejected" },
  },
} as const;
