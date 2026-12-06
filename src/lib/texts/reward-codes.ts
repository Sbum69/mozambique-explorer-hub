/**
 * Voucher/discount codes the business uploads per reward (0087 reward_codes), the code handed to
 * the tourist on redemption (delivered_code) and voucher validation at the counter.
 */
export const REWARD_CODES_TXT = {
  pt: {
    // Business: "Códigos" section of a reward
    title: "Códigos",
    show: (n: number) => `Códigos (${n})`,
    hide: "Esconder códigos",
    intro:
      "Códigos de desconto ou voucher teus (ex.: de uma loja online). Cada resgate entrega um código livre ao turista; quando acabam, a recompensa fica esgotada.",
    counts: (free: number, assigned: number) => `${free} livres · ${assigned} atribuídos`,
    textareaLabel: "Novos códigos (um por linha)",
    importFile: "Importar .csv ou .txt",
    importHint:
      "No .csv conta só a primeira coluna de cada linha. Máximo 1000 códigos por recompensa.",
    add: "Adicionar códigos",
    adding: "A adicionar…",
    added: (n: number) => (n === 1 ? "1 código adicionado." : `${n} códigos adicionados.`),
    preview: (ok: number) =>
      ok === 1 ? "1 código pronto a adicionar" : `${ok} códigos prontos a adicionar`,
    skippedDuplicates: (n: number) =>
      n === 1 ? "1 repetido ignorado" : `${n} repetidos ignorados`,
    skippedExisting: (n: number) =>
      n === 1 ? "1 já existia nesta recompensa" : `${n} já existiam nesta recompensa`,
    invalidLength: (n: number) =>
      n === 1
        ? "1 com tamanho inválido (3 a 64 caracteres)"
        : `${n} com tamanho inválido (3 a 64 caracteres)`,
    nothingToAdd: "Não há códigos novos para adicionar.",
    loading: "A carregar códigos…",
    empty: "Ainda não carregaste códigos. Sem códigos, o turista recebe só o voucher EK-….",
    free: "Livre",
    assigned: "Atribuído",
    remove: "Apagar",
    removeTitle: "Apagar este código?",
    removeBody: (code: string) => `${code}. Só os códigos livres podem ser apagados.`,
    removed: "Código apagado.",
    fileError: "Não foi possível ler o ficheiro. Usa um .csv ou .txt com um código por linha.",
    errors: {
      TOO_MANY_CODES:
        "Cada recompensa aceita no máximo 1000 códigos. Apaga códigos livres ou cria outra recompensa.",
      overLimit: (room: number) =>
        room <= 0
          ? "Esta recompensa já tem 1000 códigos (o máximo)."
          : `Só cabem mais ${room} códigos nesta recompensa (máximo 1000).`,
      duplicate: "Um destes códigos já existe nesta recompensa. Recarrega a lista e tenta de novo.",
      notApproved: "Só podes carregar códigos com o negócio aprovado e numa recompensa tua.",
      notFree: "Este código já foi atribuído a um turista e não pode ser apagado.",
      unavailable: "Os códigos não estão disponíveis neste momento.",
      generic: "Não foi possível guardar os códigos. Tenta novamente.",
    },
    // Tourist: code handed out on redemption
    redeemedTitle: "Resgate feito",
    redeemedDuplicate: "Este resgate já tinha sido feito: são os mesmos códigos.",
    ekLabel: "Voucher EKAYA (mostra no balcão)",
    deliveredLabel: "Código do negócio",
    deliveredHelp: "Usa este código onde o negócio indicar (ex.: na loja online ou no balcão).",
    copy: "Copiar",
    copyEk: "Copiar voucher EKAYA",
    copyDelivered: "Copiar código do negócio",
    copied: "Copiado",
    copyFailed: "Não foi possível copiar. Seleciona o código e copia à mão.",
    openVoucher: "Ver voucher",
    close: "Fechar",
    // Business: voucher validation
    voucherDesc:
      "Escreve o código que o turista te mostra: o voucher EK-… ou o código de desconto que carregaste. Cada código só é aceite uma vez e nunca depois da data «Válida até».",
    voucherPlaceholder: "EK-… ou código",
    validated: "Voucher válido: ficou marcado como usado agora.",
    alreadyUsed: (date: string) => `Este voucher já tinha sido usado em ${date}.`,
    expired: (date: string) =>
      `Esta recompensa expirou em ${date}. O voucher não foi aceite nem marcado como usado.`,
    // Tourist: voucher screen
    singleUse: "Cada voucher só é aceite uma vez, até à data «Válida até».",
  },
  en: {
    title: "Codes",
    show: (n: number) => `Codes (${n})`,
    hide: "Hide codes",
    intro:
      "Your own discount or voucher codes (e.g. from an online shop). Each redemption hands one free code to the tourist; when they run out, the reward is sold out.",
    counts: (free: number, assigned: number) => `${free} free · ${assigned} assigned`,
    textareaLabel: "New codes (one per line)",
    importFile: "Import .csv or .txt",
    importHint: "In a .csv only the first column of each line counts. Up to 1000 codes per reward.",
    add: "Add codes",
    adding: "Adding…",
    added: (n: number) => (n === 1 ? "1 code added." : `${n} codes added.`),
    preview: (ok: number) => (ok === 1 ? "1 code ready to add" : `${ok} codes ready to add`),
    skippedDuplicates: (n: number) =>
      n === 1 ? "1 repeated code skipped" : `${n} repeated codes skipped`,
    skippedExisting: (n: number) =>
      n === 1 ? "1 already existed in this reward" : `${n} already existed in this reward`,
    invalidLength: (n: number) =>
      n === 1
        ? "1 with an invalid length (3 to 64 characters)"
        : `${n} with an invalid length (3 to 64 characters)`,
    nothingToAdd: "There are no new codes to add.",
    loading: "Loading codes…",
    empty: "No codes uploaded yet. Without codes, the tourist only gets the EK-… voucher.",
    free: "Free",
    assigned: "Assigned",
    remove: "Delete",
    removeTitle: "Delete this code?",
    removeBody: (code: string) => `${code}. Only free codes can be deleted.`,
    removed: "Code deleted.",
    fileError: "Couldn't read the file. Use a .csv or .txt with one code per line.",
    errors: {
      TOO_MANY_CODES:
        "Each reward takes up to 1000 codes. Delete free codes or create another reward.",
      overLimit: (room: number) =>
        room <= 0
          ? "This reward already has 1000 codes (the maximum)."
          : `Only ${room} more codes fit in this reward (maximum 1000).`,
      duplicate: "One of these codes already exists in this reward. Reload the list and try again.",
      notApproved: "You can upload codes only with an approved business and for your own reward.",
      notFree: "This code was already given to a tourist and can't be deleted.",
      unavailable: "Codes are not available right now.",
      generic: "Couldn't save the codes. Please try again.",
    },
    redeemedTitle: "Redeemed",
    redeemedDuplicate: "This redemption was already made: these are the same codes.",
    ekLabel: "EKAYA voucher (show it at the counter)",
    deliveredLabel: "Business code",
    deliveredHelp:
      "Use this code where the business tells you (e.g. in its online shop or at the counter).",
    copy: "Copy",
    copyEk: "Copy EKAYA voucher",
    copyDelivered: "Copy business code",
    copied: "Copied",
    copyFailed: "Couldn't copy. Select the code and copy it by hand.",
    openVoucher: "View voucher",
    close: "Close",
    voucherDesc:
      "Type the code the tourist shows you: the EK-… voucher or the discount code you uploaded. Each code is accepted only once and never after the “Valid until” date.",
    voucherPlaceholder: "EK-… or code",
    validated: "Valid voucher: it is now marked as used.",
    alreadyUsed: (date: string) => `This voucher was already used on ${date}.`,
    expired: (date: string) =>
      `This reward expired on ${date}. The voucher was not accepted or marked as used.`,
    singleUse: "Each voucher is accepted only once, up to the “Valid until” date.",
  },
} as const;

/** Reward photo (0087 rewards.image_url, bucket reward-images) and reward type (0086 rewards.kind). */
export const REWARD_MEDIA_TXT = {
  pt: {
    photo: "Fotografia (opcional)",
    photoHelp:
      "JPG, PNG ou WebP, até 3 MB. Usa só fotografias tuas ou que tenhas autorização para usar.",
    choose: "Escolher fotografia",
    replace: "Trocar fotografia",
    remove: "Remover fotografia",
    preview: "Pré-visualização da fotografia da recompensa",
    noPhoto: "Sem fotografia",
    wrongType: "Formato não aceite. Usa JPG, PNG ou WebP.",
    tooBig: "A fotografia tem mais de 3 MB.",
    uploadError: "Não foi possível enviar a fotografia. A recompensa não foi guardada.",
    uploading: "A enviar fotografia…",
    rightsConfirm: "Confirmo que a foto é minha ou que tenho autorização para a usar",
    rightsRequired:
      "Para guardar com fotografia, confirma que a foto é tua ou que tens autorização para a usar.",
    creditPrefix: "Foto",
    kind: "Tipo",
    kindNone: "Sem tipo",
    kinds: { product: "Produto", discount: "Desconto", voucher: "Voucher", service: "Serviço" },
  },
  en: {
    photo: "Photo (optional)",
    photoHelp: "JPG, PNG or WebP, up to 3 MB. Only use your own photos or ones you may use.",
    choose: "Choose photo",
    replace: "Replace photo",
    remove: "Remove photo",
    preview: "Preview of the reward photo",
    noPhoto: "No photo",
    wrongType: "Format not accepted. Use JPG, PNG or WebP.",
    tooBig: "The photo is larger than 3 MB.",
    uploadError: "Couldn't upload the photo. The reward was not saved.",
    uploading: "Uploading photo…",
    rightsConfirm: "I confirm the photo is mine or that I have permission to use it",
    rightsRequired:
      "To save with a photo, confirm that the photo is yours or that you have permission to use it.",
    creditPrefix: "Photo",
    kind: "Type",
    kindNone: "No type",
    kinds: { product: "Product", discount: "Discount", voucher: "Voucher", service: "Service" },
  },
} as const;
