/** Public Home, shared by "/" (canonical) and "/home" so both arrive with full HTML from the server. */
import { Link } from "@tanstack/react-router";
import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  MapPin,
  Calendar,
  Compass,
  Bookmark,
  Signal,
  Heart,
  Clock,
  Store,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { interestIcon } from "@/lib/interest-icons";
import { BrandLogo } from "@/components/BrandLogo";
import { CANONICAL_HOST } from "@/lib/brand-domain";
import { PhotoCredit } from "@/components/PhotoCredit";
import { LegalFooterLinks } from "@/components/LegalFooterLinks";
import { CONTENT_TXT, PHOTOS_TXT } from "@/lib/page-texts";
import { ATLAS_SRC, atlasPoint, formatCoords } from "@/lib/atlas";
import { LEVELS, POINT_VALUES, REASON_LABELS } from "@/lib/points";
import { HeroImage, HERO_PHOTO } from "@/components/HeroImage";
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

/** Experience category → the same PT/EN label as the interest chips (raw value if unknown). */
function categoryLabel(category: string, lang: Lang): string {
  return INTEREST_OPTIONS.find((o) => o.id === category)?.label[lang] ?? category;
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
  // Destinations load at once: the hero (trip console and atlas) needs them on the first screen.
  // Everything else below the hero waits until the visitor gets near it.
  const [belowFold, near] = useNearViewport<HTMLDivElement>();
  const {
    destinations,
    loading: loadingDestinations,
    error: destinationsError,
  } = useDestinations();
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
        return p
          ? [
              {
                id: d.id,
                slug: d.slug,
                name: d.name,
                region: d.region,
                thumbnail: d.thumbnail,
                coords: d.coords,
                ...p,
              },
            ]
          : [];
      }),
    [destinations],
  );
  const featuredPin = destId === "any" ? undefined : atlasPins.find((p) => p.slug === destId);
  // The atlas card shows the chosen destination, or the first one of the database list.
  const spotlight = featuredPin ?? atlasPins[0];
  const pt = lang === "pt";

  return (
    <div className="min-h-screen bg-background">
      {/* ============ HERO: photo with a solid veil, title, trip console and atlas ============ */}
      <section className="relative overflow-hidden" aria-labelledby="home-title">
        <HeroImage
          alt={HERO_PHOTO.shows[lang as Lang]}
          className="absolute inset-0 size-full object-cover"
          priority
        />
        <div className="absolute inset-0 bg-black/60" aria-hidden="true" />
        <PhotoCredit photo={HERO_PHOTO} />
        <nav className="relative z-10 flex items-center justify-between gap-2 px-4 sm:px-10 py-5 text-white">
          <div className="flex min-w-0 items-center gap-1">
            <div className="text-white">
              <AppSidebar />
            </div>
            <div className="flex min-w-0 items-center ml-1 h-9">
              {/* Below 390px only the A with the heart, as before (the name used to hide there). */}
              <BrandLogo onDark mark className="h-8 min-[390px]:hidden" />
              <BrandLogo onDark className="hidden h-7 min-[390px]:block" />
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
                  <Link to="/login">{pt ? "Entrar" : "Sign in"}</Link>
                </Button>
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="hidden sm:inline-flex text-white hover:bg-white/10 hover:text-white"
                >
                  <Link to="/signup">{pt ? "Criar conta" : "Create account"}</Link>
                </Button>
              </>
            ) : null}
          </div>
        </nav>

        {/* `dark` scope: everything here sits on the dark photo veil, so tokens use the night values
            in both themes (the console is a night panel, as in the approved design). */}
        <div className="dark relative mx-auto grid max-w-6xl gap-10 px-4 pt-6 pb-16 text-foreground sm:px-10 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:pb-20 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="flex min-w-0 flex-col gap-7">
            <p className="eyebrow flex items-center gap-3 text-primary">
              <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
              {pt ? "Atlas · 11 províncias" : "Atlas · 11 provinces"}
            </p>
            <h1
              id="home-title"
              className="font-expanded flex flex-col uppercase text-4xl leading-[0.92] sm:text-5xl lg:text-6xl xl:text-7xl"
            >
              {pt ? (
                <>
                  <span>
                    Explora <span className="accent-word text-warning">Moçambique</span>
                  </span>
                  <span>para além da superfície.</span>
                </>
              ) : (
                <>
                  <span>
                    Explore <span className="accent-word text-warning">Mozambique</span>
                  </span>
                  <span>beyond the surface.</span>
                </>
              )}
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
              {pt
                ? "Escolhe o destino, os dias e o tipo de experiência. Nós tratamos do resto."
                : "Pick a destination, your days and the kind of experience you want. We handle the rest."}
            </p>

            {/* ============ PLAN: destination, days, interests (the trip console) ============ */}
            <div id={HOME_PLAN_ID} className="max-w-3xl scroll-mt-4">
              <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2
                  id="home-plan-title"
                  tabIndex={-1}
                  className="font-expanded text-xl uppercase leading-[0.95] text-white focus:outline-none"
                >
                  {pt ? "Para onde vais?" : "Where are you going?"}
                </h2>
                <p className="eyebrow text-white/80">{pt ? "Consola de viagem" : "Trip console"}</p>
              </div>
              {/* Console: fields side by side in one 1 px frame, the primary button joined on the right. */}
              <div className="grid rounded-md border border-input bg-background sm:grid-cols-[1.3fr_1fr_auto]">
                {/* Destination */}
                <div className="min-w-0 border-b border-border px-4 pt-3 pb-2 sm:border-b-0 sm:border-r">
                  <label className="eyebrow flex items-center gap-1.5 text-muted-foreground">
                    <MapPin className="size-3.5" aria-hidden="true" />
                    {pt ? "Destino" : "Destination"}
                  </label>
                  <LazyChoiceSelect
                    value={destId}
                    onValueChange={setDestId}
                    className="h-10 border-0 px-0 text-base shadow-none"
                    options={[
                      { value: "any", label: pt ? "Qualquer destino" : "Any destination" },
                      ...destinations.map((d) => ({ value: d.slug, label: d.name })),
                    ]}
                  />
                  {loadingDestinations && (
                    <p className="pb-1 text-[11px] text-muted-foreground">
                      {pt ? "A carregar destinos..." : "Loading destinations..."}
                    </p>
                  )}
                  {destinationsError && (
                    <p className="pb-1 text-[11px] text-muted-foreground">
                      {pt
                        ? "Não foi possível carregar os destinos. Tenta novamente mais tarde."
                        : "We couldn't load the destinations. Please try again later."}
                    </p>
                  )}
                </div>

                {/* Days */}
                <div className="min-w-0 border-b border-border px-4 pt-3 pb-2 sm:border-b-0 sm:border-r">
                  <label className="eyebrow flex items-center gap-1.5 text-muted-foreground">
                    <Calendar className="size-3.5" aria-hidden="true" />
                    {pt ? "Quantos dias?" : "How many days?"}
                  </label>
                  <LazyChoiceSelect
                    value={days}
                    onValueChange={(v) => setDays(v as DayBucket)}
                    className="h-10 border-0 px-0 text-base shadow-none"
                    options={DAY_OPTIONS.map((d) => ({
                      value: d.id,
                      label: d.label[lang as Lang],
                    }))}
                  />
                </div>

                <Button
                  size="lg"
                  onClick={applyFilters}
                  className="h-14 gap-2 rounded-none rounded-b-[5px] px-6 text-base sm:h-auto sm:min-h-[4.5rem] sm:rounded-none sm:rounded-r-[5px]"
                >
                  {pt ? "Ver recomendações" : "Show recommendations"}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              </div>

              {/* Interests */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <p className="eyebrow mr-1 text-white/80">
                  {pt ? "O que procuras?" : "What are you looking for?"}
                </p>
                {INTEREST_OPTIONS.map((opt) => {
                  const active = interests.includes(opt.id);
                  const InterestIcon = interestIcon(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleInterest(opt.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm transition-colors ${
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-input bg-background/60 text-foreground hover:bg-accent"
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

          {/* Real atlas of Mozambique; pins from the destinations in the database. The corner marks
              re-read --primary here so they take the night value of this `dark` scope. */}
          <div className="hud-frame flex flex-col gap-3 rounded-md border border-input bg-background/85 p-4 sm:p-5 [--color-primary:var(--primary)]">
            <div className="eyebrow flex justify-between gap-2 text-muted-foreground">
              <span>{pt ? "Atlas · Moçambique" : "Atlas · Mozambique"}</span>
              {atlasPins.length > 0 && (
                <span className="tabular-nums text-primary">
                  {atlasPins.length} {pt ? "destinos" : "destinations"}
                </span>
              )}
            </div>
            <div
              className="relative mx-auto aspect-[560/860] w-[55%] max-w-56 lg:w-[78%] lg:max-w-none"
              aria-hidden="true"
            >
              <img src={ATLAS_SRC.dark} alt="" className="absolute inset-0 size-full" />
              {atlasPins.map((p) => (
                <span
                  key={p.id}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary ${
                    spotlight?.id === p.id
                      ? "size-3.5 border-2 border-white"
                      : "size-2.5 border border-background"
                  }`}
                  style={{ left: `${p.x}%`, top: `${p.y}%` }}
                />
              ))}
            </div>
            {spotlight && (
              <div className="flex items-center gap-3 border-t border-border pt-3">
                <img
                  src={spotlight.thumbnail}
                  alt=""
                  width={72}
                  height={56}
                  loading="lazy"
                  decoding="async"
                  className="h-14 w-[72px] shrink-0 rounded-sm object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-expanded truncate text-sm uppercase">{spotlight.name}</p>
                  <p className="eyebrow truncate text-muted-foreground tabular-nums">
                    {spotlight.region[lang as Lang]} ·{" "}
                    {formatCoords(spotlight.coords[0], spotlight.coords[1])}
                  </p>
                </div>
                <Link
                  to="/map"
                  search={{ destination: spotlight.slug }}
                  aria-label={
                    pt ? `Ver ${spotlight.name} no mapa` : `See ${spotlight.name} on the map`
                  }
                  className="grid size-11 shrink-0 place-content-center rounded-sm border border-input text-primary hover:bg-accent"
                >
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>
      <div ref={belowFold} aria-hidden="true" />
      {/* The two Home actions (recommendations + app/business); hidden while the console is on screen. */}
      <HomeCta lang={lang as Lang} isGuest={isGuest} role={user?.role} onRecommend={goToPlan} />

      <main>
        {/* ============ 01 / DESTINATIONS ============ */}
        <DestinationsRail
          lang={lang as Lang}
          destinations={destinations}
          routes={publicRoutes}
          loading={loadingDestinations}
          selectedSlug={destId === "any" ? undefined : destId}
        />
        <div id={HOME_CTA_END_ID} aria-hidden="true" />

        {near && (
          <Suspense fallback={null}>
            <SponsoredStrip scope="home" className="px-4 sm:px-10 pb-16 max-w-6xl mx-auto" />
          </Suspense>
        )}

        {/* ============ 02 / PASSPORT: how it works, real levels and point values ============ */}
        <section
          className="border-y border-border bg-card texture-topo"
          aria-labelledby="home-passport"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-20 sm:px-10 lg:flex-row lg:items-center lg:gap-16 lg:py-24">
            <div className="flex flex-col gap-6 lg:w-[38%] lg:shrink-0">
              <p className="eyebrow text-primary">
                {pt ? "02 / Passaporte Rovuma GO" : "02 / Rovuma GO passport"}
              </p>
              <h2 id="home-passport" className="text-4xl sm:text-5xl lg:text-6xl">
                {pt ? "Como funciona" : "How it works"}
              </h2>
              <ol className="divide-y divide-border rounded-lg border border-border bg-background">
                {[
                  {
                    icon: Compass,
                    title: pt ? "Escolhe destino e dias" : "Pick destination and days",
                    desc: pt
                      ? "Define o que queres viver e por quantos dias."
                      : "Tell us what you want to experience and for how long.",
                  },
                  {
                    icon: Bookmark,
                    title: pt ? "Guarda na tua conta" : "Save it to your account",
                    desc: pt
                      ? "Roteiros, favoritos e progresso ficam na tua conta, em qualquer dispositivo."
                      : "Routes, favourites and progress stay in your account, on any device.",
                  },
                  {
                    icon: Sparkles,
                    title: pt ? "Explora e ganha pontos" : "Explore and earn points",
                    desc: pt
                      ? "Conclui atividades e roteiros com prova para subir de nível."
                      : "Complete activities and proven routes to level up.",
                  },
                ].map((step, i) => (
                  <li key={step.title} className="flex gap-4 p-4">
                    <span className="eyebrow pt-0.5 text-muted-foreground tabular-nums">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-2 font-semibold">
                        <step.icon className="size-4 text-primary" aria-hidden="true" />
                        {step.title}
                      </span>
                      <span className="mt-1 block text-sm text-muted-foreground">{step.desc}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            {/* The real level path and point values (src/lib/points.ts). */}
            <div className="flex min-w-0 flex-1 flex-col gap-7 rounded-lg border border-border bg-background p-5 sm:p-8">
              <p className="eyebrow text-muted-foreground">{pt ? "Níveis" : "Levels"}</p>
              <ol className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 sm:grid-cols-5 sm:gap-2">
                {LEVELS.map((l) => (
                  <li
                    key={l.level}
                    className="flex items-center gap-3 sm:flex-col sm:gap-2.5 sm:text-center"
                  >
                    <span
                      className="hex grid size-14 shrink-0 place-content-center bg-warning font-expanded text-2xl text-warning-foreground sm:size-[4.5rem] sm:text-3xl"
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
              <dl className="grid gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-3">
                {(["booking_completed", "route_stop_proof", "route_completed"] as const).map(
                  (reason) => (
                    <div key={reason} className="flex flex-col-reverse gap-1.5 bg-card p-4">
                      <dt className="text-sm text-muted-foreground">
                        {REASON_LABELS[reason][lang as Lang]}
                      </dt>
                      <dd className="font-mono text-2xl font-bold tabular-nums text-foreground">
                        +{POINT_VALUES[reason]}
                      </dd>
                    </div>
                  ),
                )}
              </dl>
            </div>
          </div>
        </section>

        {/* Recommendations ("Ver recomendações" scrolls here). */}
        <div id="reco" className="scroll-mt-4">
          {/* ============ FOR YOU (from saved preferences) ============ */}
          <PersonalSection lang={lang as Lang} chosen={applied} enabled={near} />

          {/* ============ 03 / CURATED ITINERARIES ============ */}
          <section
            className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-20 sm:px-10 lg:flex-row lg:gap-14 lg:py-28"
            aria-labelledby="home-routes"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-6">
              <p className="eyebrow text-primary">
                {pt ? "03 / Roteiros curados" : "03 / Curated itineraries"}
              </p>
              <h2 id="home-routes" className="text-4xl sm:text-5xl">
                {personalised
                  ? pt
                    ? "Roteiros recomendados"
                    : "Recommended itineraries"
                  : pt
                    ? "Roteiros"
                    : "Itineraries"}
              </h2>
              <p className="max-w-lg text-muted-foreground">
                {personalised
                  ? pt
                    ? "Roteiros e atividades com base nas tuas escolhas."
                    : "Itineraries and activities based on your choices."
                  : pt
                    ? "Escolhe destino, dias ou interesses acima para veres sugestões à tua medida."
                    : "Pick a destination, days or interests above to see suggestions that fit you."}
              </p>
              {recoItineraries.length > 0 && (
                <ol className="divide-y divide-border rounded-lg border border-border bg-card">
                  {recoItineraries.map((it, i) => (
                    <li key={it.id}>
                      <Link
                        to="/itinerary/$id"
                        params={{ id: it.id }}
                        className="flex items-center gap-4 p-4 transition-colors hover:bg-accent sm:px-5"
                      >
                        <span
                          className={`hex grid size-10 shrink-0 place-content-center font-mono text-xs font-bold tabular-nums ${
                            i === 0
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-foreground"
                          }`}
                          aria-hidden="true"
                        >
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="eyebrow block text-muted-foreground">
                            {it.code}
                            {it.province ? ` · ${it.province.name[lang]}` : ""}
                          </span>
                          <span className="block font-semibold leading-tight">
                            {routeTitle(it, lang)}
                          </span>
                          <span className="mt-0.5 block text-sm text-muted-foreground line-clamp-1">
                            {routeDescription(it, lang)}
                          </span>
                          <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs tabular-nums text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="size-3.5" aria-hidden="true" /> {it.durationDays}{" "}
                              {pt ? "dias" : "days"}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="size-3.5" aria-hidden="true" />{" "}
                              {routeStopCount(it)} {pt ? "paragens" : "stops"}
                            </span>
                            {routePriceMzn(it) > 0 && (
                              <span className="font-semibold text-foreground">
                                {routePriceMzn(it).toLocaleString("pt-MZ")} MZN
                              </span>
                            )}
                          </span>
                        </span>
                        <span className="sr-only">{pt ? "Ver detalhes" : "View details"}</span>
                        <ArrowRight className="size-4 shrink-0 text-primary" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
              <Button asChild size="lg" className="self-start gap-2">
                <Link to="/itineraries">
                  {pt ? "Ver todos" : "View all"}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
            {recoItineraries[0] && (
              <div className="hud-frame relative min-h-80 flex-1 overflow-hidden rounded-lg border border-border bg-card lg:min-h-[36rem]">
                <img
                  src={routeCover(recoItineraries[0])}
                  alt={routeTitle(recoItineraries[0], lang)}
                  className="absolute inset-0 size-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
                <PhotoCredit
                  src={routeCover(recoItineraries[0])}
                  label={PHOTOS_TXT[lang].provinceImage}
                />
                <span className="eyebrow absolute top-6 left-6 rounded-sm bg-black/65 px-2 py-1 text-white">
                  {recoItineraries[0].code}
                  {recoItineraries[0].province
                    ? ` · ${recoItineraries[0].province.name[lang]}`
                    : ""}
                </span>
              </div>
            )}
          </section>

          {/* ============ 04 / LOCAL ACTIVITIES (no XP labels) ============ */}
          <section className="border-y border-border" aria-labelledby="home-activities">
            <div className="mx-auto flex max-w-6xl flex-col gap-9 px-4 py-20 sm:px-10 lg:py-24">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-col gap-3">
                  <p className="eyebrow text-primary">
                    {pt ? "04 / Atividades locais" : "04 / Local activities"}
                  </p>
                  <h2 id="home-activities" className="text-4xl sm:text-5xl">
                    {personalised
                      ? pt
                        ? "Atividades para ti"
                        : "Activities for you"
                      : pt
                        ? "Atividades"
                        : "Activities"}
                  </h2>
                </div>
                <Link
                  to="/experiences"
                  className="inline-flex min-h-11 items-center gap-2 font-medium text-primary underline-offset-4 hover:underline"
                >
                  {pt ? "Ver todas" : "View all"}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {recoExperiences.map((e) => (
                  <Link
                    key={e.id}
                    to="/experiences"
                    className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-colors hover:border-primary"
                  >
                    <span className="relative block h-48">
                      <img
                        src={e.image}
                        alt={e.title[lang as Lang]}
                        className="size-full object-cover"
                        loading="lazy"
                        decoding="async"
                      />
                      <PhotoCredit src={e.image} />
                    </span>
                    <span className="flex flex-1 flex-col gap-2.5 p-5">
                      <span className="eyebrow text-primary">
                        {e.location} · {categoryLabel(e.category, lang as Lang)}
                      </span>
                      <span className="text-lg font-bold leading-tight">
                        {e.title[lang as Lang]}
                      </span>
                      <span className="text-sm text-muted-foreground line-clamp-2">
                        {e.description[lang as Lang]}
                      </span>
                      <span className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-3 text-sm text-muted-foreground">
                        <span className="truncate">{e.host}</span>
                        <span className="shrink-0 font-mono tabular-nums font-semibold text-foreground">
                          {formatPrice(e.priceMzn, lang)}
                        </span>
                      </span>
                      <span className="flex items-center justify-between font-mono text-xs tabular-nums text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3.5" aria-hidden="true" /> {e.durationHours}h
                        </span>
                        <span className="inline-flex items-center gap-1 font-sans text-sm text-primary group-hover:underline">
                          {pt ? "Ver detalhes" : "View details"}
                          <ArrowRight className="size-3.5" aria-hidden="true" />
                        </span>
                      </span>
                    </span>
                  </Link>
                ))}
                {loadingExperiences && (
                  <div className="h-80 animate-pulse rounded-lg border border-border bg-muted/40" />
                )}
                {experiencesError && (
                  <p className="rounded-lg border border-border bg-card p-5 text-sm text-muted-foreground">
                    {pt
                      ? "Não foi possível carregar as experiências agora."
                      : "We couldn't load the experiences right now."}
                  </p>
                )}
                {!loadingExperiences && !experiencesError && recoExperiences.length === 0 && (
                  <p className="rounded-lg border border-dashed border-border bg-card p-5 text-sm text-muted-foreground">
                    {pt
                      ? "Ainda não existem experiências disponíveis."
                      : "No experiences available yet."}
                  </p>
                )}
              </div>

              {/* Story stops: hidden until the legends are validated (translations stay in src/data). */}
              {SHOW_STORY_STOPS && (
                <div>
                  <h3 className="font-expanded mb-4 text-lg uppercase tracking-tight">
                    {pt ? "Locais imperdíveis" : "Unmissable places"}
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {recoStories.map((s) => (
                      <Card key={s.id} className="h-full hover:border-primary transition-colors">
                        <CardContent className="p-5">
                          <p className="eyebrow inline-flex items-center gap-1.5 text-muted-foreground">
                            <Sparkles className="size-3" aria-hidden="true" />
                            Story Stop
                          </p>
                          <h3 className="mt-3 font-semibold leading-tight">{s.title[lang]}</h3>
                          <p className="mt-1 text-xs text-muted-foreground inline-flex items-center gap-1">
                            <MapPin className="size-3" aria-hidden="true" /> {s.location[lang]}
                          </p>
                          <p className="mt-3 text-sm text-muted-foreground line-clamp-3">
                            {s.story[lang]}
                          </p>
                          {/* Only stories whose itinerary exists in the database link to it. */}
                          {s.routeId && (
                            <Button asChild size="sm" variant="ghost" className="mt-3 -ml-2">
                              <Link to="/itinerary/$id" params={{ id: s.routeId }}>
                                {pt ? "Explorar roteiro" : "Explore itinerary"}
                                <ArrowRight className="size-3.5" aria-hidden="true" />
                              </Link>
                            </Button>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* ============ 05 / FOR BUSINESSES (contrast band; same texts as JoinRovumaCard) ============ */}
        <section className="bg-primary text-primary-foreground" aria-labelledby="home-business">
          <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-20 sm:px-10 md:flex-row md:items-center md:justify-between lg:py-24">
            <div className="flex items-start gap-5">
              <div className="grid size-12 shrink-0 place-content-center rounded-md border border-primary-foreground/50">
                <Store className="size-5" aria-hidden="true" />
              </div>
              <div>
                <p className="eyebrow">{pt ? "05 / Para negócios" : "05 / For businesses"}</p>
                <h2 id="home-business" className="mt-3 text-3xl sm:text-4xl lg:text-5xl">
                  {CONTENT_TXT[lang as Lang].joinTitle}
                </h2>
                <p className="mt-4 max-w-xl text-base leading-relaxed">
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

        {/* ============ 06 / NEWS & UPDATES ============ */}
        <section
          className="mx-auto max-w-6xl px-4 py-20 sm:px-10 lg:py-24"
          aria-labelledby="home-news"
        >
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-3">
              <p className="eyebrow text-primary">{pt ? "06 / Notícias" : "06 / News"}</p>
              <h2 id="home-news" className="text-3xl sm:text-4xl">
                {pt ? "Notícias e atualizações de Moçambique" : "News & updates from Mozambique"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {pt
                  ? "Últimas notícias sobre Moçambique · Fonte: Google News"
                  : "Latest news about Mozambique · Source: Google News"}
              </p>
            </div>
            <Link
              to="/news-alerts"
              className="inline-flex min-h-11 items-center gap-2 font-medium text-primary underline-offset-4 hover:underline"
            >
              {pt ? "Ver todas" : "View all"}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <HomeLiveNews lang={lang} enabled={near} />
        </section>

        {/* ============ OFFLINE + IMPACT ============ */}
        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-10">
          <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-2">
            <div className="bg-card p-6 sm:p-8">
              <p className="eyebrow flex items-center gap-2 text-muted-foreground">
                <Signal className="size-4 text-primary" aria-hidden="true" />
                {pt ? "Rede" : "Network"}
              </p>
              <h3 className="mt-4 text-xl font-semibold">
                {pt ? "Pensada para redes fracas" : "Built for weak networks"}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {pt
                  ? "Muitos destinos em Moçambique têm internet limitada. As páginas do Rovuma GO são leves e as imagens comprimidas, para abrirem mesmo com pouca rede. A app ainda precisa de ligação à internet."
                  : "Many destinations in Mozambique have limited internet. Rovuma GO pages are light and images compressed, so they open even on a weak connection. The app still needs an internet connection."}
              </p>
            </div>
            <div className="bg-card p-6 sm:p-8">
              <p className="eyebrow flex items-center gap-2 text-muted-foreground">
                <Heart className="size-4 text-primary" aria-hidden="true" />
                {pt ? "Impacto" : "Impact"}
              </p>
              <h3 className="mt-4 text-xl font-semibold">
                {pt ? "Impacto nas comunidades" : "Impact on communities"}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {pt
                  ? "Cada experiência reservada liga-te diretamente a pequenos negócios, guias e cooperativas locais. Viajas melhor e a tua viagem deixa um rasto positivo."
                  : "Every booked experience connects you directly with local businesses, guides and cooperatives. Travel better — and leave a positive footprint."}
              </p>
              <Button asChild variant="link" className="mt-2 px-0">
                <Link to="/impact">{pt ? "Ver o nosso impacto" : "See our impact"}</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-background texture-topo">
        <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 pt-16 pb-8 sm:px-10">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <BrandLogo tagline className="h-12" />
            <p className="eyebrow text-muted-foreground">{CANONICAL_HOST}</p>
          </div>
          <div className="rounded-md border border-border bg-background p-4">
            <LegalFooterLinks />
          </div>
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
    <section className="px-4 sm:px-10 pt-20 max-w-6xl mx-auto">
      <div>
        <p className="eyebrow text-primary">{lang === "pt" ? "Para ti" : "For you"}</p>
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
