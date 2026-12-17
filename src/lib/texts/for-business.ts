/** FOR_BUSINESS_TXT (see src/lib/page-texts.ts). Both languages must have the same keys. */

export const FOR_BUSINESS_TXT = {
  pt: {
    metaTitle: "Para negócios — Rovuma GO",
    metaDescription:
      "Mostra o teu negócio a quem visita Moçambique. Perfil grátis, comissão só sobre reservas pagas e destaques opcionais.",
    nav: "Para negócios",
    heroTitle: "O teu negócio, visível para quem visita Moçambique",
    heroBody:
      "O Rovuma GO liga turistas a negócios locais e comunitários: alojamento, restaurantes, lojas, guias e atividades.",
    freeTitle: "Grátis para começar",
    freeBody:
      "Criar o perfil e publicar atividades não custa nada. Recebes pedidos de reserva no painel e decides se confirmas ou recusas.",
    ctaInterest: "Quero aderir",
    ctaRegister: "Já tenho conta: registar o negócio",
    commissionTitle: "Comissão clara",
    commissionBody:
      "Mostramos sempre o total descontado. Os valores abaixo vêm das condições comerciais em vigor.",
    highlightsTitle: "Destaques opcionais",
    highlightsBody: (week: string, month: string) =>
      `Podes aparecer com a etiqueta Patrocinado na página inicial, numa província ou numa categoria: ${week} por semana ou ${month} por mês. Paga-se por M-Pesa e recebes um comprovativo.`,
    founderTitle: "Programa Parceiro Fundador",
    founderBody: (n: number, months: number, rate: string, free: number) =>
      `Os primeiros ${n} negócios pagam ${rate} de comissão durante ${months} meses e têm ${free} destaque(s) grátis.`,
    founderLeft: (n: number) =>
      n === 0 ? "Já não há lugares de Parceiro Fundador." : `Lugares ainda disponíveis: ${n}.`,
    founderUnknown: "Não foi possível confirmar os lugares disponíveis.",
    faqTitle: "Perguntas frequentes",
    faq: [
      {
        q: "Quanto custa estar no Rovuma GO?",
        a: "O perfil e as atividades são grátis. A comissão só se aplica a reservas pagas no Rovuma GO; hoje ainda não há pagamento na aplicação, por isso nada é cobrado sobre reservas.",
      },
      {
        q: "Como recebo as reservas?",
        a: "O turista faz o pedido na aplicação, recebes uma notificação e confirmas ou recusas no painel do negócio.",
      },
      {
        q: "O que preciso para publicar uma atividade?",
        a: "Preço (pode ser grátis), capacidade, pelo menos um horário, local, uma fotografia, título em inglês, descrição em português e em inglês, e um contacto do negócio. O painel mostra o que falta.",
      },
      {
        paid: true,
        q: "O que é um destaque?",
        a: "Um cartão com a etiqueta Patrocinado, por uma semana ou um mês. Não muda a ordem dos outros resultados. O Rovuma GO confirma o pedido e o pagamento antes de o ativar.",
      },
      {
        q: "Em que línguas aparece o meu negócio?",
        a: "Em português e em inglês. Por isso pedimos os textos nas duas línguas.",
      },
      {
        q: "Posso sair quando quiser?",
        a: "Sim. Não há fidelização: escreve-nos e retiramos o negócio da aplicação.",
      },
    ],
    formTitle: "Pedido de adesão",
    formIntro:
      "Deixa os teus dados e a equipa do Rovuma GO contacta-te. Não é preciso criar conta.",
    businessName: "Nome do negócio",
    province: "Província",
    category: "Categoria",
    choose: "Escolher…",
    contactName: "O teu nome",
    contact: "Telefone ou email",
    contactHint: "Ex.: +258 84 123 4567 ou nome@exemplo.com",
    acceptsBookings: "Aceitas reservas?",
    yes: "Sim",
    no: "Não",
    message: "Mensagem (opcional)",
    website: "Não preenchas este campo",
    privacyNote:
      "Usamos estes dados só para te contactar sobre a adesão. Ver a Política de Privacidade.",
    send: "Enviar pedido",
    sending: "A enviar…",
    sent: "Pedido enviado. Vamos contactar-te em breve.",
    err_businessName: "Indica o nome do negócio.",
    err_province: "Escolhe a província.",
    err_category: "Escolhe a categoria.",
    err_contactName: "Indica o teu nome.",
    err_contact: "Indica um telefone ou um email válido.",
    errRate: "Já recebemos vários pedidos deste acesso hoje. Tenta amanhã ou escreve-nos.",
    errSend: "Não foi possível enviar. Tenta novamente.",
    contactUs: (email: string) => `Dúvidas? Escreve para ${email}.`,
    // admin
    adminTitle: "Pedidos Para negócios",
    adminIntro:
      "Pedidos enviados na página Para negócios. Cria o negócio como rascunho (importação) e envia o convite ao dono.",
    status_new: "Novo",
    status_contacted: "Contactado",
    status_converted: "Convertido",
    status_discarded: "Descartado",
    filterAll: "Todos",
    empty: "Não há pedidos.",
    bookingsYes: "Aceita reservas",
    bookingsNo: "Não aceita reservas",
    markContacted: "Marcar como contactado",
    discard: "Descartar",
    reopen: "Voltar a novo",
    convert: "Criar negócio a partir do pedido",
    convertTitle: "Criar o negócio e o convite?",
    convertBody:
      "O negócio fica pendente (não público) até estar completo e aprovado. É criado um convite para o dono.",
    converted: "Negócio criado. Copia o link do convite e envia-o ao dono.",
    copyInvite: "Copiar link do convite",
    copied: "Link copiado.",
    note: "Nota",
    errDuplicate: "Já existe um negócio com esse nome nessa província.",
    errAction: "Não foi possível concluir a ação.",
    loading: "A carregar…",
    errLoad: "Não foi possível carregar os pedidos.",
    retry: "Tentar novamente",
  },
  en: {
    metaTitle: "For businesses — Rovuma GO",
    metaDescription:
      "Show your business to people visiting Mozambique. Free profile, commission only on paid bookings and optional highlights.",
    nav: "For businesses",
    heroTitle: "Your business, seen by people visiting Mozambique",
    heroBody:
      "Rovuma GO connects visitors with local and community businesses: lodging, restaurants, shops, guides and activities.",
    freeTitle: "Free to start",
    freeBody:
      "Creating the profile and publishing activities costs nothing. You get booking requests in the dashboard and decide to confirm or decline them.",
    ctaInterest: "I want to join",
    ctaRegister: "I have an account: register the business",
    commissionTitle: "Clear commission",
    commissionBody:
      "We always show the total deducted. The figures below come from the commercial terms in force.",
    highlightsTitle: "Optional highlights",
    highlightsBody: (week: string, month: string) =>
      `You can appear with the Sponsored label on the home page, in a province or in a category: ${week} per week or ${month} per month. Payment is by M-Pesa and you get a proof of payment.`,
    founderTitle: "Founding Partner programme",
    founderBody: (n: number, months: number, rate: string, free: number) =>
      `The first ${n} businesses pay ${rate} commission for ${months} months and get ${free} free highlight(s).`,
    founderLeft: (n: number) =>
      n === 0 ? "There are no Founding Partner places left." : `Places still available: ${n}.`,
    founderUnknown: "Could not confirm the places available.",
    faqTitle: "Frequently asked questions",
    faq: [
      {
        q: "How much does it cost to be on Rovuma GO?",
        a: "The profile and activities are free. Commission only applies to bookings paid on Rovuma GO; there is no payment in the app yet, so nothing is charged on bookings.",
      },
      {
        q: "How do I get bookings?",
        a: "The visitor sends a request in the app, you get a notification and you confirm or decline it in the business dashboard.",
      },
      {
        q: "What do I need to publish an activity?",
        a: "Price (it can be free), capacity, at least one schedule, location, a photo, an English title, a description in Portuguese and in English, and a business contact. The dashboard shows what is missing.",
      },
      {
        paid: true,
        q: "What is a highlight?",
        a: "A card with the Sponsored label for one week or one month. It does not change the order of other results. Rovuma GO confirms the request and the payment before it goes live.",
      },
      {
        q: "In which languages does my business appear?",
        a: "In Portuguese and in English. That is why we ask for texts in both languages.",
      },
      {
        q: "Can I leave whenever I want?",
        a: "Yes. There is no lock-in: write to us and we remove the business from the app.",
      },
    ],
    formTitle: "Request to join",
    formIntro: "Leave your details and the Rovuma GO team will contact you. No account needed.",
    businessName: "Business name",
    province: "Province",
    category: "Category",
    choose: "Choose…",
    contactName: "Your name",
    contact: "Phone or email",
    contactHint: "E.g. +258 84 123 4567 or name@example.com",
    acceptsBookings: "Do you take bookings?",
    yes: "Yes",
    no: "No",
    message: "Message (optional)",
    website: "Do not fill in this field",
    privacyNote: "We only use these details to contact you about joining. See the Privacy Policy.",
    send: "Send request",
    sending: "Sending…",
    sent: "Request sent. We will contact you soon.",
    err_businessName: "Enter the business name.",
    err_province: "Choose the province.",
    err_category: "Choose the category.",
    err_contactName: "Enter your name.",
    err_contact: "Enter a valid phone number or email.",
    errRate:
      "We have already received several requests from this connection today. Try tomorrow or write to us.",
    errSend: "Could not send. Please try again.",
    contactUs: (email: string) => `Questions? Write to ${email}.`,
    adminTitle: "For businesses requests",
    adminIntro:
      "Requests sent on the For businesses page. Create the business as a draft (import) and send the invite to the owner.",
    status_new: "New",
    status_contacted: "Contacted",
    status_converted: "Converted",
    status_discarded: "Discarded",
    filterAll: "All",
    empty: "There are no requests.",
    bookingsYes: "Takes bookings",
    bookingsNo: "Does not take bookings",
    markContacted: "Mark as contacted",
    discard: "Discard",
    reopen: "Back to new",
    convert: "Create business from request",
    convertTitle: "Create the business and the invite?",
    convertBody:
      "The business stays pending (not public) until it is complete and approved. An invite for the owner is created.",
    converted: "Business created. Copy the invite link and send it to the owner.",
    copyInvite: "Copy invite link",
    copied: "Link copied.",
    note: "Note",
    errDuplicate: "A business with that name already exists in that province.",
    errAction: "Could not complete the action.",
    loading: "Loading…",
    errLoad: "Could not load the requests.",
    retry: "Try again",
  },
} as const;

/** Assistant phase 1 (FAQ, no language model): help panel and the admin window. */
