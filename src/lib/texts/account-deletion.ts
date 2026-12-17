/**
 * ACCOUNT_DELETION_TXT (see src/lib/page-texts.ts): the public page /apagar-conta, the web link that
 * Google Play asks for and that App Store review checks. It describes what public.delete_my_account
 * does; change both together. Both languages must have the same keys.
 */

export const ACCOUNT_DELETION_TXT = {
  pt: {
    metaTitle: "Apagar a conta",
    title: "Apagar a conta",
    intro:
      "Podes apagar a tua conta e os teus dados a qualquer momento, no site ou na aplicação para iOS e Android.",
    howTitle: "Como apagar",
    steps: [
      "Entra na tua conta.",
      "Abre Definições → Privacidade → Apagar conta.",
      "Escreve APAGAR para confirmar.",
    ],
    openSettings: "Abrir as definições",
    noAccessTitle: "Sem acesso à conta",
    noAccess: (email: string) =>
      `Se já não consegues entrar, escreve para ${email} a partir do email da conta e pede o apagamento. Respondemos no prazo de 30 dias e podemos pedir que confirmes a identidade.`,
    blockedTitle: "Quando ainda não é possível",
    blocked:
      "Enquanto tiveres reservas futuras pendentes ou confirmadas (cancela-as primeiro) ou, num negócio, enquanto houver reservas futuras de clientes. A última conta de administração também não pode ser apagada.",
    whatTitle: "O que é apagado",
    deleted:
      "Sem reservas nem negócio registado: a conta e os dados ligados a ela são apagados de imediato.",
    anonymised:
      "Com reservas ou um negócio: a conta é anonimizada de imediato. O nome, a foto, o telefone, o email, a palavra-passe e as preferências são apagados e o login deixa de funcionar. São apagados os favoritos, as notificações, as publicações e reações na comunidade, as visitas e o progresso dos roteiros. As reservas passadas ficam com o negócio, sem o teu nome nem contactos, e o teu negócio fica suspenso.",
    keptTitle: "O que fica",
    kept: [
      "Os roteiros que criaste e que foram aprovados como públicos continuam disponíveis para outros viajantes; os restantes são apagados.",
      "Os comprovativos de pagamento de destaques, pelo prazo exigido pela lei para documentos contabilísticos.",
      "As fotos que enviaste deixam de aparecer na aplicação; os ficheiros são retirados do armazenamento numa limpeza periódica, ainda em preparação.",
    ],
    privacy: "Política de Privacidade",
  },
  en: {
    metaTitle: "Delete your account",
    title: "Delete your account",
    intro:
      "You can delete your account and your data at any time, on the website or in the iOS and Android app.",
    howTitle: "How to delete",
    steps: [
      "Sign in to your account.",
      "Open Settings → Privacy → Delete account.",
      "Type DELETE to confirm.",
    ],
    openSettings: "Open settings",
    noAccessTitle: "No access to your account",
    noAccess: (email: string) =>
      `If you can no longer sign in, write to ${email} from the account's email address and ask for deletion. We reply within 30 days and may ask you to confirm your identity.`,
    blockedTitle: "When it is not possible yet",
    blocked:
      "While you have future pending or confirmed bookings (cancel them first) or, for a business, while it has future customer bookings. The last administrator account cannot be deleted either.",
    whatTitle: "What is deleted",
    deleted:
      "No bookings and no registered business: the account and the data linked to it are deleted immediately.",
    anonymised:
      "With bookings or a business: the account is anonymised immediately. Your name, photo, phone, email, password and preferences are erased and sign-in stops working. Favourites, notifications, community posts and reactions, visits and itinerary progress are deleted. Past bookings stay with the business without your name or contacts, and your business is suspended.",
    keptTitle: "What stays",
    kept: [
      "Itineraries you created that were approved as public remain available to other travellers; the others are deleted.",
      "Payment receipts for featured listings, for the period the law requires for accounting records.",
      "Photos you uploaded no longer appear in the app; the files are removed from storage in a periodic clean-up that is still being prepared.",
    ],
    privacy: "Privacy Policy",
  },
} as const;
