/** Public Home, shared by "/" (canonical) and "/home" so both arrive with full HTML from the server. */
import { Link } from "@tanstack/react-router";
import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Sparkles,
  MapPin,
  Calendar,
  Compass,
  Bookmark,
  Signal,
  Heart,
  Star,
  Clock,
  Store,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { interestIcon } from "@/lib/interest-icons";
import { BrandLogo } from "@/components/BrandLogo";
import { PhotoCredit } from "@/components/PhotoCredit";
import { LegalFooterLinks } from "@/components/LegalFooterLinks";
import { CONTENT_TXT, PHOTOS_TXT } from "@/lib/page-texts";
import { ATLAS_SRC, atlasPoint, formatCoords } from "@/lib/atlas";
import { LEVELS } from "@/lib/points";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LazyChoiceSelect } from "@/components/LazyChoiceSelect";
import { useAuth } from "@/contexts/AuthContext";
import { useLang, type Lang } from "@/contexts/LanguageContext";
import { LanguageToggle } from "@/components/LanguageToggle";
import { UserMenu } from "@/components/UserMenu";
import { ThemeToggle } from "@/components/ThemeToggle";
import { NotificationsBell } from "@/components/NotificationsBell";
import { AppSidebar } from "@/components/AppSidebar";

import { useDestinations } from "@/hooks/useDestinations";
import { type ExperienceCategory } from "@/lib/experiences";
import { useExperiences } from "@/hooks/useExperiences";
import { useRecommendations } from "@/hooks/useRecommendations";
import { recommendRoutes, type TravelPreferences } from "@/lib/recommendations";
import { clearVisitorChoice, readVisitorChoice, saveVisitorChoice } from "@/lib/visitor-choice";
import {
  CommunityExperienceCard,
  CommunityExperienceDialog,
} from "@/components/CommunityExperienceCard";
import type { CommunityExperience } from "@/lib/community-experiences";
import { useRouteCatalogue } from "@/hooks/useRoutes";
import {
  routeCover,
  routeDescription,
  routePriceMzn,
  routeStopCount,
  routeTitle,
} from "@/lib/routes";
import { SAMPLE_ITINERARIES } from "@/data/itineraries";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getLiveNews } from "@/lib/news.functions";

import { HomeStory } from "@/components/home/HomeStory";
import { HOME_CTA_END_ID, HOME_PLAN_ID, HomeCta } from "@/components/home/HomeCta";
import { useNearViewport } from "@/hooks/useNearViewport";
import { DestinationsRail } from "@/components/home/DestinationsRail";
import { formatPrice } from "@/lib/price";

const SponsoredStrip = lazy(() =>
  import("@/components/SponsoredStrip").then((m) => ({ default: m.SponsoredStrip })),
);

// Same colours as NotificationsBell variant="onDark": the top bar sits on the dark hero photo.
const ON_HERO = "text-white hover:bg-white/10 hover:text-white";

const OnboardingModal = lazy(() =>
  import("@/components/OnboardingModal").then((m) => ({ default: m.OnboardingModal })),
);

// ---- Filter model ----
type DayBucket = "any" | "1" | "2-3" | "4-7" | "7+";
type Interest = ExperienceCategory | "heritage";

const INTEREST_OPTIONS: { id: Interest; label: { pt: string; en: string } }[] = [
  { id: "beach", label: { pt: "Praias e natureza", en: "Beaches & nature" } },
  { id: "culture", label: { pt: "Cultura e história", en: "Culture & history" } },
  {
    id: "community",
    label: { pt: "Experiências comunitárias", en: "Community experiences" },
  },
  { id: "food", label: { pt: "Gastronomia", en: "Food & cuisine" } },
  { id: "nature", label: { pt: "Vida selvagem / safaris", en: "Wildlife & safaris" } },
  { id: "adventure", label: { pt: "Aventura", en: "Adventure" } },
];

const DAY_OPTIONS: { id: DayBucket; label: { pt: string; en: string } }[] = [
  { id: "any", label: { pt: "Qualquer duração", en: "Any length" } },
  { id: "1", label: { pt: "1 dia", en: "1 day" } },
  { id: "2-3", label: { pt: "2 a 3 dias", en: "2–3 days" } },
  { id: "4-7", label: { pt: "4 a 7 dias", en: "4–7 days" } },
  { id: "7+", label: { pt: "Mais de 7 dias", en: "7+ days" } },
];

/** Days saved on a profile → the selector bucket that contains them. */
function bucketFor(days: number | undefined): DayBucket {
  if (!days) return "any";
  if (days <= 1) return "1";
  if (days <= 3) return "2-3";
  if (days <= 7) return "4-7";
  return "7+";
}

function bucketMax(b: DayBucket): number | undefined {
  if (b === "any") return undefined;
  if (b === "1") return 1;
  if (b === "2-3") return 3;
  if (b === "4-7") return 7;
  return 99;
}

/** Legacy sample stories: not validated yet, so not shown (decision I18N-2). */
const SHOW_STORY_STOPS = false;

// Story Stops extracted from itineraries
const STORY_STOPS = SAMPLE_ITINERARIES.flatMap((it) =>
  it.route
    .filter((s) => s.type === "story")
    .map((s) => ({
      id: `${it.id}-${s.id}`,
      routeId: it.routeId,
      title: { pt: s.title ?? "", en: s.titleEn ?? s.title ?? "" },
      location: { pt: s.location ?? "", en: s.locationEn ?? s.location ?? "" },
      story: { pt: s.story ?? "", en: s.storyEn ?? s.story ?? "" },
    })),
);

export function HomePage() {
  const { user, needsOnboarding, isGuest: guestRole, isAuthenticated } = useAuth();
  const isGuest = guestRole || !isAuthenticated;
  const { lang } = useLang();

  const [showOnboarding, setShowOnboarding] = useState(false);
  // Loaded only for accounts that still need it; kept mounted once opened so it can animate closed.
  const [onboardingMounted, setOnboardingMounted] = useState(false);
  useEffect(() => {
    if (showOnboarding) setOnboardingMounted(true);
  }, [showOnboarding]);
  // Everything below the story waits until the visitor gets near it: the first load is the story
  // (server HTML) only, without the catalogue requests and their rendering.
  const [belowFold, near] = useNearViewport<HTMLDivElement>();
  const {
    destinations,
    loading: loadingDestinations,
    error: destinationsError,
  } = useDestinations(undefined, { enabled: near });
  const {
    experiences,
    loading: loadingExperiences,
    error: experiencesError,
  } = useExperiences({ enabled: near });
  const { publicRoutes } = useRouteCatalogue(null, { enabled: near });
  // Nothing is pre-selected: recommendations only say "for you" when there is a real choice.
  const [destId, setDestId] = useState<string>("any");
  const [days, setDays] = useState<DayBucket>("any");
  const [interests, setInterests] = useState<Interest[]>([]);
  const [applied, setApplied] = useState<TravelPreferences | undefined>(undefined);

  // An account with saved preferences starts from them (same data the dashboard uses).
  const saved = user?.preferences;
  useEffect(() => {
    if (!saved || applied) return;
    if (saved.province) setDestId(saved.province);
    setDays(bucketFor(saved.durationDays));
    if (saved.interests?.length) setInterests(saved.interests as Interest[]);
  }, [saved, applied]);

  useEffect(() => {
    if (needsOnboarding) setShowOnboarding(true);
  }, [needsOnboarding]);

  // "Ver recomendações": the plan card, which feeds the shared recommendation logic.
  function goToPlan() {
    const el = document.getElementById(HOME_PLAN_ID);
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    document.getElementById("home-plan-title")?.focus({ preventScroll: true });
  }

  function toggleInterest(id: Interest) {
    setInterests((curr) => (curr.includes(id) ? curr.filter((x) => x !== id) : [...curr, id]));
  }

  function applyFilters() {
    const choice: TravelPreferences = {
      province: destId === "any" ? undefined : destId,
      durationDays: bucketMax(days),
      interests,
    };
    setApplied(choice);
    // A visitor's choice is carried into the onboarding after sign-up (then saved on the profile).
    if (isGuest) saveVisitorChoice(choice);
    const el = document.getElementById("reco");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ---- Recommendations: the shared rules of lib/recommendations (same as the dashboard) ----
  const reco = useRecommendations(4, applied, { enabled: near });
  const personalised = reco.personalised;
  const recoItineraries = useMemo(
    () =>
      personalised
        ? recommendRoutes(publicRoutes, reco.preferences, reco.preferredDestination, 4).map(
            (r) => r.item,
          )
        : publicRoutes.slice(0, 4),
    [personalised, publicRoutes, reco.preferences, reco.preferredDestination],
  );
  const recoExperiences = useMemo(
    () => (personalised ? reco.recommendedExperiences.map((r) => r.item) : experiences.slice(0, 4)),
    [personalised, reco.recommendedExperiences, experiences],
  );

  const recoStories = STORY_STOPS.slice(0, 3);

  // Hero atlas: pins only for destinations whose real coordinates fall on the drawing.
  const atlasPins = useMemo(
    () =>
      destinations.flatMap((d) => {
        const p = atlasPoint(d.coords[0], d.coords[1]);
        return p ? [{ id: d.id, slug: d.slug, name: d.name, coords: d.coords, ...p }] : [];
      }),
    [destinations],
  );
  const featuredPin = destId === "any" ? undefined : atlasPins.find((p) => p.slug === destId);
  const pt = lang === "pt";

  return (
    <div className="min-h-screen bg-background">
      {/* ============ STORY (approved motion; first frame = hero, server HTML) ============ */}
      <HomeStory
        lang={lang as Lang}
        nav={
          <nav className="relative z-10 flex items-center justify-between gap-2 px-4 sm:px-10 py-5 text-white">
            <div className="flex min-w-0 items-center gap-1">
              <div className="text-white">
                <AppSidebar />
              </div>
              <div className="flex min-w-0 items-center ml-1 h-9">
                {/* Below 390px only the A with the heart, as before (the name used to hide there). */}
                <BrandLogo onDark mark className="h-8 min-[390px]:hidden" />
                <BrandLogo onDark className="hidden h-6 min-[390px]:block" />
              </div>
            </div>
            {/* Phones: tighter spacing, logo without the wordmark below 390px; the second action stays in the side menu. */}
            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <NotificationsBell variant="onDark" />
              <ThemeToggle className={ON_HERO} />
              <LanguageToggle className={ON_HERO} />
              <UserMenu />
              {isGuest ? (
                <>
                  <Button
                    asChild
                    size="sm"
                    className="bg-card text-foreground hover:bg-card/90 font-semibold gap-1.5"
                  >
                    <Link to="/login">{lang === "pt" ? "Entrar" : "Sign in"}</Link>
                  </Button>
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="hidden sm:inline-flex text-white hover:bg-white/10 hover:text-white"
                  >
                    <Link to="/signup">{lang === "pt" ? "Criar conta" : "Create account"}</Link>
                  </Button>
                </>
              ) : null}
            </div>
          </nav>
        }
        intro={
          // `dark` scope: the intro always sits on the dark photo veil, so tokens use the night values.
          <div className="dark max-w-6xl lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-10">
            <div>
              <p className="eyebrow text-primary">
                {pt ? "Atlas · 11 províncias" : "Atlas · 11 provinces"}
              </p>
              <h1 className="mt-4 font-expanded uppercase text-4xl sm:text-5xl lg:text-6xl max-w-3xl leading-[0.95]">
                {pt ? (
                  <>
                    Explora <span className="accent-word">Moçambique</span> para além da superfície.
                  </>
                ) : (
                  <>
                    Explore <span className="accent-word">Mozambique</span> beyond the surface.
                  </>
                )}
              </h1>
              <p className="mt-5 text-base sm:text-lg text-white/85 max-w-2xl">
                {pt
                  ? "Escolhe o destino, os dias e o tipo de experiência. Nós tratamos do resto."
                  : "Pick a destination, your days and the kind of experience you want. We handle the rest."}
              </p>
            </div>
            {/* Real atlas of Mozambique; pins from the destinations in the database (decorative:
                the same destinations are listed in the rail below). The corner marks re-read
                --primary here so they take the night value of this `dark` scope. */}
            <div
              className="hud-frame hidden lg:block w-52 xl:w-60 bg-black/40 p-3 [--color-primary:var(--primary)]"
              aria-hidden="true"
            >
              <div className="relative aspect-[560/860]">
                <img src={ATLAS_SRC.dark} alt="" className="absolute inset-0 size-full" />
                {atlasPins.map((p) => (
                  <span
                    key={p.id}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary ${
                      featuredPin?.id === p.id
                        ? "size-3.5 border-2 border-white"
                        : "size-2.5 border border-background"
                    }`}
                    style={{ left: `${p.x}%`, top: `${p.y}%` }}
                  />
                ))}
              </div>
              <p className="eyebrow mt-2 text-white/85">
                {pt ? "Atlas · Moçambique" : "Atlas · Mozambique"}
              </p>
              {featuredPin && (
                <p className="eyebrow mt-1 text-white tabular-nums">
                  {featuredPin.name} · {formatCoords(featuredPin.coords[0], featuredPin.coords[1])}
                </p>
              )}
            </div>
          </div>
        }
      />
      <div ref={belowFold} aria-hidden="true" />
      {/* The two Home actions (story + destinations); the dashboard link replaces the old hero one. */}
      <HomeCta lang={lang as Lang} isGuest={isGuest} role={user?.role} onRecommend={goToPlan} />

      {/* ============ PLAN: destination, days, interests ============ */}
      <section id={HOME_PLAN_ID} className="px-4 sm:px-10 pt-10 max-w-6xl mx-auto scroll-mt-4">
        <div className="rounded-lg bg-card text-card-foreground border border-border p-5 sm:p-6">
          <p className="eyebrow text-primary">{pt ? "Consola de viagem" : "Trip console"}</p>
          <h2
            id="home-plan-title"
            tabIndex={-1}
            className="mt-2 font-expanded uppercase text-2xl sm:text-3xl leading-[0.95] mb-5 focus:outline-none"
          >
            {lang === "pt" ? "Para onde vais?" : "Where are you going?"}
          </h2>
          {/* Console: fields side by side in one 1 px frame, the primary button joined on the right (lg). */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_auto] lg:gap-0 lg:rounded-md lg:border lg:border-border lg:divide-x lg:divide-border">
            {/* Destination */}
            <div className="lg:p-3">
              <label className="eyebrow text-muted-foreground flex items-center gap-1.5 mb-1.5">
                <MapPin className="size-3.5" />
                {lang === "pt" ? "Destino" : "Destination"}
              </label>
              <LazyChoiceSelect
                value={destId}
                onValueChange={setDestId}
                className="h-11"
                options={[
                  { value: "any", label: lang === "pt" ? "Qualquer destino" : "Any destination" },
                  ...destinations.map((d) => ({ value: d.slug, label: d.name })),
                ]}
              />
              {loadingDestinations && (
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  {lang === "pt" ? "A carregar destinos..." : "Loading destinations..."}
                </p>
              )}
              {destinationsError && (
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  {lang === "pt"
                    ? "Não foi possível carregar os destinos. Tenta novamente mais tarde."
                    : "We couldn't load the destinations. Please try again later."}
                </p>
              )}
            </div>

            {/* Days */}
            <div className="lg:p-3">
              <label className="eyebrow text-muted-foreground flex items-center gap-1.5 mb-1.5">
                <Calendar className="size-3.5" />
                {lang === "pt" ? "Quantos dias?" : "How many days?"}
              </label>
              <LazyChoiceSelect
                value={days}
                onValueChange={(v) => setDays(v as DayBucket)}
                className="h-11"
                options={DAY_OPTIONS.map((d) => ({ value: d.id, label: d.label[lang as Lang] }))}
              />
            </div>

            <Button
              size="lg"
              onClick={applyFilters}
              className="h-11 gap-2 lg:h-auto lg:self-stretch lg:rounded-l-none lg:px-6"
            >
              {lang === "pt" ? "Ver recomendações" : "Show recommendations"}
              <ArrowRight className="size-4" />
            </Button>
          </div>

          {/* Interests pills */}
          <div className="mt-5">
            <p className="eyebrow text-muted-foreground mb-2">
              {lang === "pt" ? "O que procuras?" : "What are you looking for?"}
            </p>
            <div className="flex flex-wrap gap-2">
              {INTEREST_OPTIONS.map((opt) => {
                const active = interests.includes(opt.id);
                const InterestIcon = interestIcon(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleInterest(opt.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm border transition-colors ${
                      active
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card text-foreground border-input hover:bg-accent"
                    }`}
                  >
                    <InterestIcon className="size-4" aria-hidden="true" />
                    {opt.label[lang as Lang]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <DestinationsRail
        lang={lang as Lang}
        destinations={destinations}
        routes={publicRoutes}
        loading={loadingDestinations}
      />
      <div id={HOME_CTA_END_ID} aria-hidden="true" />

      {near && (
        <Suspense fallback={null}>
          <SponsoredStrip scope="home" className="px-6 sm:px-10 pt-12 max-w-6xl mx-auto" />
        </Suspense>
      )}

      {/* ============ PERSONALISED (from saved preferences) ============ */}
      <PersonalSection lang={lang as Lang} chosen={applied} enabled={near} />

      {/* ============ RECOMMENDATIONS ============ */}
      <section id="reco" className="px-6 sm:px-10 py-16 max-w-6xl mx-auto">
        <div className="flex items-end justify-between flex-wrap gap-4">
          <div>
            <p className="eyebrow text-muted-foreground">
              {pt ? "03 / Descobrir" : "03 / Discover"}
            </p>
            <h2 className="mt-2 font-expanded uppercase text-3xl sm:text-4xl leading-[0.95]">
              {personalised
                ? lang === "pt"
                  ? "Sugestões para a tua viagem"
                  : "Suggestions for your trip"
                : lang === "pt"
                  ? "Descobrir"
                  : "Discover"}
            </h2>
            <p className="mt-2 text-muted-foreground">
              {personalised
                ? lang === "pt"
                  ? "Roteiros e atividades com base nas tuas escolhas."
                  : "Itineraries and activities based on your choices."
                : lang === "pt"
                  ? "Escolhe destino, dias ou interesses acima para veres sugestões à tua medida."
                  : "Pick a destination, days or interests above to see suggestions that fit you."}
            </p>
          </div>
        </div>

        {/* Itineraries */}
        <RecoRow
          title={
            personalised
              ? lang === "pt"
                ? "Roteiros recomendados"
                : "Recommended itineraries"
              : lang === "pt"
                ? "Roteiros"
                : "Itineraries"
          }
          link={{ to: "/itineraries", label: lang === "pt" ? "Ver todos" : "View all" }}
        >
          {recoItineraries.map((it) => (
            <div key={it.id}>
              <Card className="overflow-hidden h-full hover:border-primary transition-colors">
                <div className="relative aspect-[16/10]">
                  <img
                    src={routeCover(it)}
                    alt={routeTitle(it, lang)}
                    className="size-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                  <PhotoCredit src={routeCover(it)} label={PHOTOS_TXT[lang].provinceImage} />
                  {it.province && (
                    <Badge className="absolute top-3 left-3">{it.province.name[lang]}</Badge>
                  )}
                </div>
                <CardContent className="p-4">
                  <p className="eyebrow text-muted-foreground mb-1.5">{it.code}</p>
                  <h3 className="font-semibold leading-tight">{routeTitle(it, lang)}</h3>
                  <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                    {routeDescription(it, lang)}
                  </p>
                  <div className="mt-3 flex items-center gap-3 text-xs font-mono tabular-nums text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3.5" /> {it.durationDays}{" "}
                      {lang === "pt" ? "dias" : "days"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3.5" /> {routeStopCount(it)}{" "}
                      {lang === "pt" ? "paragens" : "stops"}
                    </span>
                    {routePriceMzn(it) > 0 && (
                      <span className="ml-auto font-mono tabular-nums font-semibold text-foreground">
                        {routePriceMzn(it).toLocaleString("pt-MZ")} MZN
                      </span>
                    )}
                  </div>
                  <Button asChild size="sm" variant="outline" className="mt-4 w-full">
                    <Link to="/itinerary/$id" params={{ id: it.id }}>
                      {lang === "pt" ? "Ver detalhes" : "View details"}
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </div>
          ))}
        </RecoRow>

        {/* Experiences */}
        <RecoRow
          title={
            personalised
              ? lang === "pt"
                ? "Atividades para ti"
                : "Activities for you"
              : lang === "pt"
                ? "Atividades"
                : "Activities"
          }
          link={{ to: "/experiences", label: lang === "pt" ? "Ver todas" : "View all" }}
        >
          {recoExperiences.map((e) => (
            <div key={e.id}>
              <Card className="overflow-hidden h-full hover:border-primary transition-colors">
                <div className="relative aspect-[16/10]">
                  <img
                    src={e.image}
                    alt={e.title[lang as Lang]}
                    className="size-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                  <PhotoCredit src={e.image} />
                  <Badge variant="secondary" className="absolute top-3 left-3 capitalize">
                    {e.category}
                  </Badge>
                </div>
                <CardContent className="p-4">
                  <h3 className="font-semibold leading-tight">{e.title[lang as Lang]}</h3>
                  <p className="mt-1 text-xs text-muted-foreground inline-flex items-center gap-1">
                    <MapPin className="size-3" /> {e.location}
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
                    {e.description[lang as Lang]}
                  </p>
                  <div className="mt-3 flex items-center gap-3 text-xs font-mono tabular-nums text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3.5" /> {e.durationHours}h
                    </span>
                    <span className="ml-auto font-mono tabular-nums font-semibold text-foreground">
                      {formatPrice(e.priceMzn, lang)}
                    </span>
                  </div>
                  <Button asChild size="sm" variant="outline" className="mt-4 w-full">
                    <Link to="/experiences">{lang === "pt" ? "Ver detalhes" : "View details"}</Link>
                  </Button>
                </CardContent>
              </Card>
            </div>
          ))}
          {loadingExperiences && <Card className="h-56 animate-pulse bg-muted/40" />}
          {experiencesError && (
            <Card className="p-5 text-sm text-muted-foreground">
              {lang === "pt"
                ? "Não foi possível carregar as experiências agora."
                : "We couldn't load the experiences right now."}
            </Card>
          )}
          {!loadingExperiences && !experiencesError && recoExperiences.length === 0 && (
            <Card className="p-5 text-sm text-muted-foreground">
              {lang === "pt"
                ? "Ainda não existem experiências disponíveis."
                : "No experiences available yet."}
            </Card>
          )}
        </RecoRow>

        {/* Story stops: hidden until the legends are validated (translations stay in src/data). */}
        {SHOW_STORY_STOPS && (
          <RecoRow title={lang === "pt" ? "Locais imperdíveis" : "Unmissable places"}>
            {recoStories.map((s) => (
              <div key={s.id}>
                <Card className="h-full hover:border-primary transition-colors">
                  <CardContent className="p-5">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-0.5 text-xs text-accent-foreground">
                      <Sparkles className="size-3" />
                      Story Stop
                    </div>
                    <h3 className="mt-3 font-semibold leading-tight">{s.title[lang]}</h3>
                    <p className="mt-1 text-xs text-muted-foreground inline-flex items-center gap-1">
                      <MapPin className="size-3" /> {s.location[lang]}
                    </p>
                    <p className="mt-3 text-sm text-muted-foreground line-clamp-3">
                      {s.story[lang]}
                    </p>
                    {/* Only stories whose itinerary exists in the database link to it. */}
                    {s.routeId && (
                      <Button asChild size="sm" variant="ghost" className="mt-3 -ml-2">
                        <Link to="/itinerary/$id" params={{ id: s.routeId }}>
                          {lang === "pt" ? "Explorar roteiro" : "Explore itinerary"}
                          <ArrowRight className="size-3.5" />
                        </Link>
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </div>
            ))}
          </RecoRow>
        )}
      </section>

      {/* ============ HOW IT WORKS ============ */}
      <section className="bg-muted texture-topo border-y border-border">
        <div className="px-6 sm:px-10 py-16 max-w-6xl mx-auto">
          <p className="eyebrow text-muted-foreground">
            {pt ? "04 / Como funciona" : "04 / How it works"}
          </p>
          <h2 className="mt-2 font-expanded uppercase text-3xl sm:text-4xl leading-[0.95]">
            {lang === "pt" ? "Como funciona" : "How it works"}
          </h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {[
              {
                icon: Compass,
                title: lang === "pt" ? "Escolhe destino e dias" : "Pick destination and days",
                desc:
                  lang === "pt"
                    ? "Define o que queres viver e por quantos dias."
                    : "Tell us what you want to experience and for how long.",
              },
              {
                icon: Bookmark,
                title: lang === "pt" ? "Guarda na tua conta" : "Save it to your account",
                desc:
                  lang === "pt"
                    ? "Roteiros, favoritos e progresso ficam na tua conta, em qualquer dispositivo."
                    : "Routes, favourites and progress stay in your account, on any device.",
              },
              {
                icon: Sparkles,
                title: lang === "pt" ? "Explora e ganha pontos" : "Explore and earn points",
                desc:
                  lang === "pt"
                    ? "Conclui atividades e roteiros com prova para subir de nível."
                    : "Complete activities and proven routes to level up.",
              },
            ].map((step, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="size-11 rounded-md border border-border text-primary grid place-content-center">
                      <step.icon className="size-5" aria-hidden="true" />
                    </div>
                    <span className="eyebrow text-muted-foreground tabular-nums" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="mt-4 font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{step.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          {/* The real level path (src/lib/points.ts), as hex medallions. */}
          <div className="mt-4 rounded-lg border border-border bg-card p-5 sm:p-6">
            <p className="eyebrow text-muted-foreground">{pt ? "Níveis" : "Levels"}</p>
            <ol className="mt-4 grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 sm:grid-cols-5">
              {LEVELS.map((l) => (
                <li key={l.level} className="flex items-center gap-3 sm:flex-col sm:text-center">
                  <span
                    className="hex grid size-12 shrink-0 place-content-center bg-warning font-mono text-lg font-bold text-warning-foreground"
                    aria-hidden="true"
                  >
                    {l.level}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{l.name[lang as Lang]}</span>
                    <span className="eyebrow block text-muted-foreground tabular-nums">
                      {pt ? `Nível ${l.level}` : `Level ${l.level}`} · {l.minPoints} pts
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ============ NEWS & UPDATES ============ */}
      <section className="px-6 sm:px-10 py-16 max-w-6xl mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="eyebrow text-muted-foreground">{pt ? "05 / Notícias" : "05 / News"}</p>
            <h2 className="mt-2 font-expanded uppercase text-2xl sm:text-3xl leading-[0.95]">
              {lang === "pt"
                ? "Notícias e atualizações de Moçambique"
                : "News & updates from Mozambique"}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {lang === "pt"
                ? "Últimas notícias sobre Moçambique · Fonte: Google News"
                : "Latest news about Mozambique · Source: Google News"}
            </p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link to="/news-alerts">
              {lang === "pt" ? "Ver todas" : "View all"}
              <ArrowRight className="size-3.5 ml-1" />
            </Link>
          </Button>
        </div>
        <HomeLiveNews lang={lang} enabled={near} />
      </section>

      {/* ============ OFFLINE + IMPACT ============ */}
      <section className="px-6 sm:px-10 pb-16 max-w-6xl mx-auto grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="p-6">
            <div className="size-11 rounded-md border border-border text-primary grid place-content-center">
              <Signal className="size-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-xl font-semibold">
              {lang === "pt" ? "Pensada para redes fracas" : "Built for weak networks"}
            </h3>
            <p className="mt-2 text-muted-foreground text-sm leading-relaxed">
              {lang === "pt"
                ? "Muitos destinos em Moçambique têm internet limitada. As páginas do EKAYA são leves e as imagens comprimidas, para abrirem mesmo com pouca rede. A app ainda precisa de ligação à internet."
                : "Many destinations in Mozambique have limited internet. EKAYA pages are light and images compressed, so they open even on a weak connection. The app still needs an internet connection."}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="size-11 rounded-md border border-border text-primary grid place-content-center">
              <Heart className="size-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-xl font-semibold">
              {lang === "pt" ? "Impacto nas comunidades" : "Impact on communities"}
            </h3>
            <p className="mt-2 text-muted-foreground text-sm leading-relaxed">
              {lang === "pt"
                ? "Cada experiência reservada liga-te diretamente a pequenos negócios, guias e cooperativas locais. Viajas melhor e a tua viagem deixa um rasto positivo."
                : "Every booked experience connects you directly with local businesses, guides and cooperatives. Travel better — and leave a positive footprint."}
            </p>
            <Button asChild variant="link" className="mt-2 px-0">
              <Link to="/impact">{lang === "pt" ? "Ver o nosso impacto" : "See our impact"}</Link>
            </Button>
          </CardContent>
        </Card>
      </section>

      {/* ============ FOR BUSINESSES (contrast band; same texts as JoinEkayaCard) ============ */}
      <section className="bg-primary text-primary-foreground" aria-labelledby="home-business">
        <div className="px-6 sm:px-10 py-12 max-w-6xl mx-auto flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4">
            <div className="size-11 shrink-0 rounded-md border border-primary-foreground/50 grid place-content-center">
              <Store className="size-5" aria-hidden="true" />
            </div>
            <div>
              <p className="eyebrow">{pt ? "Para negócios" : "For businesses"}</p>
              <h2
                id="home-business"
                className="mt-2 font-expanded uppercase text-2xl sm:text-3xl leading-[0.95]"
              >
                {CONTENT_TXT[lang as Lang].joinTitle}
              </h2>
              <p className="mt-2 max-w-xl text-sm sm:text-base">
                {CONTENT_TXT[lang as Lang].joinBody}
              </p>
            </div>
          </div>
          <Button
            asChild
            size="lg"
            className="shrink-0 gap-2 bg-primary-foreground text-primary hover:bg-primary-foreground/90"
          >
            <Link to="/para-negocios">
              {CONTENT_TXT[lang as Lang].joinCta}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>

      <footer className="border-t border-border bg-card">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <LegalFooterLinks />
        </div>
      </footer>

      {onboardingMounted && (
        <Suspense fallback={null}>
          <OnboardingModal
            open={showOnboarding}
            initial={readVisitorChoice()}
            onComplete={() => {
              clearVisitorChoice();
              setShowOnboarding(false);
            }}
          />
        </Suspense>
      )}
    </div>
  );
}

// ---- Helper row component ----
function RecoRow({
  title,
  link,
  children,
}: {
  title: string;
  link?: { to: string; label: string };
  children: React.ReactNode;
}) {
  return (
    <div className="mt-10">
      <div className="flex items-end justify-between mb-4">
        <h3 className="font-expanded uppercase text-lg tracking-tight">{title}</h3>
        {link && (
          <Button asChild variant="ghost" size="sm">
            <Link to={link.to}>
              {link.label}
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
    </div>
  );
}

// ---- Personalised recommendations, built from the saved profile preferences ----
function PersonalSection({
  lang,
  chosen,
  enabled,
}: {
  lang: Lang;
  chosen?: TravelPreferences;
  enabled: boolean;
}) {
  const {
    personalised,
    preferences,
    preferredDestination,
    recommendedExperiences,
    recommendedDestinations,
    recommendedCommunity,
    loading,
    error,
  } = useRecommendations(4, chosen, { enabled });
  const [openCommunity, setOpenCommunity] = useState<CommunityExperience | null>(null);

  const interestLabel = (id: string) =>
    INTEREST_OPTIONS.find((opt) => opt.id === (id as Interest))?.label[lang] ?? id;

  return (
    <section className="px-6 sm:px-10 pt-14 max-w-6xl mx-auto">
      <div>
        <p className="eyebrow text-muted-foreground">
          {lang === "pt" ? "02 / Para ti" : "02 / For you"}
        </p>
        <h2 className="mt-2 font-expanded uppercase text-3xl sm:text-4xl leading-[0.95]">
          {personalised
            ? lang === "pt"
              ? "Recomendado para ti"
              : "Recommended for you"
            : lang === "pt"
              ? "Explora o que Moçambique tem para oferecer"
              : "Explore what Mozambique has to offer"}
        </h2>
        <p className="mt-2 text-muted-foreground">
          {personalised ? (
            <>
              {lang === "pt" ? "Com base " : "Based on "}
              {preferredDestination
                ? `${lang === "pt" ? "no teu destino " : "on your destination "}${preferredDestination.name}`
                : lang === "pt"
                  ? "nas tuas preferências"
                  : "on your preferences"}
              {preferences.interests?.length
                ? ` · ${preferences.interests.map(interestLabel).slice(0, 3).join(", ")}`
                : ""}
              {" · "}
              <Link to="/preferences" className="underline hover:text-foreground">
                {lang === "pt" ? "editar preferências" : "edit preferences"}
              </Link>
            </>
          ) : (
            <>
              {lang === "pt"
                ? "Completa as tuas preferências para receberes sugestões à tua medida."
                : "Complete your preferences to get suggestions tailored to you."}{" "}
              <Link to="/preferences" className="underline hover:text-foreground">
                {lang === "pt" ? "definir preferências" : "set preferences"}
              </Link>
            </>
          )}
        </p>
      </div>

      {loading && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Card key={i} className="h-56 animate-pulse bg-muted/40" />
          ))}
        </div>
      )}

      {!loading && error && (
        <Card className="mt-6 p-5 text-sm text-muted-foreground">
          {lang === "pt"
            ? "Não foi possível carregar as recomendações agora. Tenta novamente."
            : "We couldn't load the recommendations right now. Please try again."}
        </Card>
      )}

      {!loading && !error && personalised && recommendedExperiences.length > 0 && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {recommendedExperiences.map(({ item, reasons, matchesProvince }) => (
            <Card
              key={item.id}
              className="overflow-hidden h-full hover:border-primary transition-colors"
            >
              <div className="relative aspect-[16/10]">
                <img
                  src={item.image}
                  alt={item.title[lang]}
                  className="size-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
                <PhotoCredit src={item.image} />
                <Badge variant="secondary" className="absolute top-3 left-3 capitalize">
                  {item.category}
                </Badge>
              </div>
              <CardContent className="p-4">
                <h3 className="font-semibold leading-tight">{item.title[lang]}</h3>
                <p className="mt-1 text-xs text-muted-foreground inline-flex items-center gap-1">
                  <MapPin className="size-3" /> {item.location}
                </p>
                {(reasons.length > 0 || matchesProvince) && (
                  <p className="mt-2 text-xs text-primary font-medium">
                    {lang === "pt" ? "Combina com " : "Matches "}
                    {reasons.length > 0
                      ? reasons.map(interestLabel).slice(0, 2).join(" e ")
                      : (preferredDestination?.name ?? item.province ?? "")}
                  </p>
                )}
                <div className="mt-3 flex items-center gap-3 text-xs font-mono tabular-nums text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3.5" /> {item.durationHours}h
                  </span>
                  <span className="ml-auto font-mono tabular-nums font-semibold text-foreground">
                    {formatPrice(item.priceMzn, lang)}
                  </span>
                </div>
                <Button asChild size="sm" variant="outline" className="mt-4 w-full">
                  <Link to="/experiences">{lang === "pt" ? "Ver detalhes" : "View details"}</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!loading && !error && personalised && recommendedDestinations.length > 0 && (
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {recommendedDestinations.map(({ item, reasons }) => (
            <Card key={item.id} className="overflow-hidden hover:border-primary transition-colors">
              <div className="relative aspect-[16/9]">
                <img
                  src={item.image}
                  alt={item.name}
                  className="size-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
                <PhotoCredit src={item.image} />
              </div>
              <CardContent className="p-4">
                <h3 className="font-semibold leading-tight">{item.name}</h3>
                <p className="text-xs text-muted-foreground">{item.region[lang]}</p>
                {reasons.length > 0 && (
                  <p className="mt-2 text-xs text-primary font-medium">
                    {lang === "pt" ? "Baseado nos teus interesses" : "Based on your interests"}
                  </p>
                )}
                <Button asChild size="sm" variant="outline" className="mt-4 w-full">
                  <Link to="/map">{lang === "pt" ? "Ver no mapa" : "View on map"}</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!loading && !error && personalised && recommendedCommunity.length > 0 && (
        <div className="mt-8">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-expanded uppercase text-lg">
              {lang === "pt" ? "Grátis e sem reserva" : "Free, no booking"}
            </h3>
            <Link to="/community-experiences" className="text-sm text-primary hover:underline">
              {lang === "pt" ? "Ver todas" : "See all"}
            </Link>
          </div>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recommendedCommunity.map(({ item }) => (
              <CommunityExperienceCard
                key={item.id}
                item={item}
                onOpen={() => setOpenCommunity(item)}
              />
            ))}
          </div>
          <CommunityExperienceDialog item={openCommunity} onClose={() => setOpenCommunity(null)} />
        </div>
      )}

      {!loading && !error && personalised && recommendedExperiences.length === 0 && (
        <Card className="mt-6 p-5 text-sm text-muted-foreground">
          {lang === "pt"
            ? "Ainda não há experiências suficientes para recomendar. Explora tudo o que existe abaixo."
            : "There aren't enough experiences to recommend yet. Explore everything below."}
        </Card>
      )}
    </section>
  );
}

/** The 3 latest headlines of the same live feed as /news-alerts (Google News RSS, cached on the server). */
function HomeLiveNews({ lang, enabled }: { lang: Lang; enabled: boolean }) {
  const pt = lang === "pt";
  const fetchNews = useServerFn(getLiveNews);
  const q = useQuery({
    queryKey: ["live-news", lang],
    queryFn: () => fetchNews({ data: { lang } }),
    staleTime: 10 * 60 * 1000,
    enabled,
  });
  const fmt = (iso: string) =>
    new Date(iso).toLocaleDateString(pt ? "pt-PT" : "en-GB", { day: "2-digit", month: "short" });

  if (q.isPending) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
        {[0, 1, 2].map((k) => (
          <div key={k} className="h-40 rounded-lg border border-border bg-card animate-pulse" />
        ))}
      </div>
    );
  }
  const items = q.data?.status === "ok" ? q.data.items.slice(0, 3) : [];
  if (!items.length) {
    return (
      <p
        role="status"
        className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground"
      >
        {pt
          ? "Não foi possível carregar as notícias agora. Tenta novamente mais tarde."
          : "Couldn't load the news right now. Please try again later."}
      </p>
    );
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((n) => (
        <Card
          key={n.link}
          className="h-full flex flex-col p-5 hover:border-primary transition-colors"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="eyebrow truncate max-w-[60%] text-muted-foreground">{n.source}</span>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {fmt(n.pubDate)}
            </span>
          </div>
          <h3 className="font-bold text-base leading-tight mb-2 flex-1 line-clamp-4">{n.title}</h3>
          <Button asChild variant="link" size="sm" className="self-start mt-3 p-0">
            <a href={n.link} target="_blank" rel="noopener noreferrer">
              {pt ? "Ler notícia →" : "Read story →"}
              <span className="sr-only">
                {pt ? " (abre noutra janela)" : " (opens in a new window)"}
              </span>
            </a>
          </Button>
        </Card>
      ))}
    </div>
  );
}
