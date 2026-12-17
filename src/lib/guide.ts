import { supabase } from "@/integrations/supabase/client";
import { REWARD_OFFER_TXT } from "@/lib/texts/reward-offer";

/**
 * First-entry guide of the panels. Each step points at a real element of the page
 * (data-guide="<target>"); steps whose element is not on screen are left out.
 * The account remembers the outcome in the database (profiles.guide_*, 0068), never in localStorage.
 */
export type GuideRole = "tourist" | "business";
export type GuideOutcome = "completed" | "skipped" | "dismissed";

export interface GuideStep {
  target: string;
  title: { pt: string; en: string };
  body: { pt: string; en: string };
}

export const GUIDE_STEPS: Record<GuideRole, GuideStep[]> = {
  tourist: [
    {
      target: "prefs",
      title: { pt: "Escolhe as tuas preferências", en: "Choose your preferences" },
      body: {
        pt: "Destino, dias e interesses: é com isto que o Rovuma GO te recomenda roteiros.",
        en: "Destination, days and interests: this is what Rovuma GO uses to recommend itineraries.",
      },
    },
    {
      target: "reco",
      title: { pt: "Vê as recomendações", en: "See your recommendations" },
      body: {
        pt: "Aqui aparece o roteiro oficial que mais combina contigo.",
        en: "The official itinerary that best matches you shows up here.",
      },
    },
    {
      target: "routes",
      title: { pt: "Segue um roteiro", en: "Follow an itinerary" },
      body: {
        pt: "Começa um roteiro e conclui cada paragem com uma fotografia.",
        en: "Start an itinerary and complete each stop with a photo.",
      },
    },
    {
      target: "points",
      title: { pt: "Jogos, pontos e recompensas", en: "Games, points and rewards" },
      body: {
        pt: "Ganhas pontos com paragens, jogos e quizzes, e trocas-os por recompensas.",
        en: "Earn points from stops, games and quizzes, and redeem them for rewards.",
      },
    },
    {
      target: "book",
      title: { pt: "Reserva uma experiência", en: "Book an experience" },
      body: {
        pt: "Atividades de negócios locais, com o preço e a disponibilidade de cada uma.",
        en: "Activities by local businesses, each with its price and availability.",
      },
    },
  ],
  business: [
    {
      target: "biz-profile",
      title: { pt: "Completa o perfil", en: "Complete your profile" },
      body: {
        pt: "Nome, contactos, fotografias e localização: é o que os viajantes veem.",
        en: "Name, contacts, photos and location: this is what travellers see.",
      },
    },
    {
      target: "biz-create",
      title: { pt: "Cria uma experiência", en: "Create an experience" },
      body: {
        pt: "Descreve a atividade, o preço e os horários. Fica pública depois da aprovação.",
        en: "Describe the activity, price and times. It goes public once approved.",
      },
    },
    {
      target: "biz-bookings",
      title: { pt: "Vê as reservas", en: "See your bookings" },
      body: {
        pt: "Os pedidos dos viajantes chegam aqui: confirma ou recusa cada um.",
        en: "Travellers' requests arrive here: confirm or decline each one.",
      },
    },
    {
      // Optional step (the guide can be skipped): same text as after the registration.
      target: "biz-rewards",
      title: { pt: REWARD_OFFER_TXT.pt.title, en: REWARD_OFFER_TXT.en.title },
      body: { pt: REWARD_OFFER_TXT.pt.body, en: REWARD_OFFER_TXT.en.body },
    },
  ],
};

/** "Ver o guia outra vez" (Help menu) asks the open panel to show its guide. */
export const OPEN_GUIDE_EVENT = "ekaya:open-guide";

/** Outcome saved for this account, or null when the guide was never finished or skipped. */
export async function fetchGuideOutcome(
  userId: string,
  role: GuideRole,
): Promise<GuideOutcome | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("guide_tourist, guide_business")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const value = role === "tourist" ? data?.guide_tourist : data?.guide_business;
  return isGuideOutcome(value) ? value : null;
}

function isGuideOutcome(value: string | null | undefined): value is GuideOutcome {
  return value === "completed" || value === "skipped" || value === "dismissed";
}

export async function saveGuideOutcome(role: GuideRole, outcome: GuideOutcome) {
  const { error } = await supabase.rpc("set_my_guide", { _guide: role, _status: outcome });
  if (error) throw new Error(error.message);
}
