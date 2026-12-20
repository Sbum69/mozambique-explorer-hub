import { createFileRoute, useNavigate, ClientOnly } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useEffect, useRef, useState, lazy, Suspense } from "react";
import {
  Check,
  Navigation,
  X,
  Loader2,
  LocateFixed,
  Undo2,
  ExternalLink,
  Route as RouteIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { InterestIcon } from "@/components/InterestIcon";
import { PhotoCredit } from "@/components/PhotoCredit";
import { Badge } from "@/components/ui/badge";
import { useLang } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { useAuthGate } from "@/contexts/AuthGateContext";
import { usePersonalPrefs } from "@/hooks/usePersonalPrefs";
import { usePrefilledFilters } from "@/hooks/usePrefilledFilters";
import { inPreferredProvinces } from "@/lib/pref-filters";
import { LanguageToggle } from "@/components/LanguageToggle";
import { UserMenu } from "@/components/UserMenu";
import { ThemeToggle } from "@/components/ThemeToggle";
import { NotificationsBell } from "@/components/NotificationsBell";
import { ExploreLinks } from "@/components/ExploreLinks";
import { AppSidebar } from "@/components/AppSidebar";
import { type Destination } from "@/lib/destinations";
import { loadDestinationsForRoute, useDestinations } from "@/hooks/useDestinations";
import { useWhenVisible } from "@/hooks/useWhenVisible";
import { FavoriteButton } from "@/components/FavoriteButton";
import {
  COMMUNITY_CATEGORIES,
  fetchCommunityExperiences,
  type CommunityCategory,
  type CommunityExperience,
} from "@/lib/community-experiences";
import { addVisit, directionsUrls, fetchMyVisits, hasValidCoords, removeVisit } from "@/lib/visits";
import { BackButton } from "@/components/BackButton";
import { formatCoords } from "@/lib/atlas";
import { locateDevice, locateErrorText } from "@/lib/native";

const InteractiveMap = lazy(() =>
  import("@/components/InteractiveMap").then((m) => ({ default: m.InteractiveMap })),
);

export const Route = createFileRoute("/map")({
  head: () => ({
    meta: [
      { title: "Mapa Interativo — Rovuma GO" },
      {
        name: "description",
        content: "Mapa interativo de Moçambique com destinos comunitários autênticos.",
      },
      { property: "og:title", content: "Mapa Interativo — Rovuma GO" },
      {
        property: "og:description",
        content: "Mapa interativo de Moçambique com destinos comunitários autênticos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  // Destinations come with the server render (list and images in the HTML); the map itself
  // still loads in the browser.
  loader: () => loadDestinationsForRoute(),
  validateSearch: (
    search: Record<string, unknown>,
  ): { destination?: string; community?: string; category?: CommunityCategory } => ({
    ...(typeof search.destination === "string" ? { destination: search.destination } : {}),
    ...(typeof search.community === "string" ? { community: search.community } : {}),
    ...(typeof search.category === "string" &&
    COMMUNITY_CATEGORIES.some((c) => c.id === search.category && c.id !== "all")
      ? { category: search.category as CommunityCategory }
      : {}),
  }),
  component: MapPage,
});

function MapPage() {
  const { t, lang } = useLang();
  const { isAuthenticated, authUser } = useAuth();
  const { requireAccount } = useAuthGate();
  const navigate = useNavigate();
  const {
    destination: linkedSlug,
    community: linkedCommunity,
    category: linkedCategory,
  } = Route.useSearch();
  const [communityCategory, setCommunityCategory] = useState<CommunityCategory | "all">(
    linkedCategory ?? "all",
  );
  const [selectedCommunityId, setSelectedCommunityId] = useState<string | null>(
    linkedCommunity ?? null,
  );
  useEffect(() => {
    setCommunityCategory(linkedCategory ?? "all");
  }, [linkedCategory]);
  useEffect(() => {
    setSelectedCommunityId(linkedCommunity ?? null);
  }, [linkedCommunity]);
  // Starts on the saved provinces (unless a link points at a destination); "Show all" never changes
  // the preferences.
  const personalPrefs = usePersonalPrefs();
  const mapFilters = usePrefilledFilters<{ onlyMine: boolean }>(
    personalPrefs.hasPrefs && !linkedSlug ? { onlyMine: true } : null,
    { onlyMine: false },
  );
  const hasProvincePrefs = personalPrefs.hasPrefs;
  const showAllDestinations = !mapFilters.value.onlyMine;
  const isPreferred = (d: Destination) => inPreferredProvinces(d.province, personalPrefs);
  // Destinations already in the server HTML: show them at once (no entrance fade on the LCP card).
  const serverDestinations = Route.useLoaderData();
  const {
    destinations,
    loading: loadingDestinations,
    error: destinationsError,
    isEmpty,
    reload,
  } = useDestinations(serverDestinations);
  const [selected, setSelected] = useState<Destination | null>(null);
  const visibleDestinations =
    hasProvincePrefs && !showAllDestinations ? destinations.filter(isPreferred) : destinations;

  const mappable = visibleDestinations.filter((d) => hasValidCoords(d.coords));

  useEffect(() => {
    if (!destinations.length) return;
    setSelected(
      (current) =>
        current ??
        (linkedSlug
          ? destinations.find((d) => d.slug === linkedSlug || d.id === linkedSlug)
          : undefined) ??
        destinations.find((d) => inPreferredProvinces(d.province, personalPrefs)) ??
        destinations[0],
    );
  }, [destinations, personalPrefs, linkedSlug]);

  const [origin, setOrigin] = useState<[number, number] | null>(null);
  const [focus, setFocus] = useState<[number, number] | null>(null);
  const [locating, setLocating] = useState(false);
  useEffect(() => {
    if (
      linkedSlug &&
      selected &&
      (selected.slug === linkedSlug || selected.id === linkedSlug) &&
      hasValidCoords(selected.coords)
    )
      setFocus(selected.coords);
  }, [linkedSlug, selected]);
  const [directionsOpen, setDirectionsOpen] = useState(false);
  const [visited, setVisited] = useState<Set<string>>(new Set());
  const [savingVisit, setSavingVisit] = useState(false);
  const detailRef = useRef<HTMLDivElement>(null);
  const userId = isAuthenticated ? (authUser?.id ?? null) : null;
  const pt = lang === "pt";

  // Community (free) experiences: own layer and own marker, never mixed with destinations.
  const [communityItems, setCommunityItems] = useState<CommunityExperience[]>([]);
  const [showDestinations, setShowDestinations] = useState(true);
  const [showCommunity, setShowCommunity] = useState(true);
  const filteredCommunity = communityItems.filter(
    (c) =>
      (communityCategory === "all" || c.category === communityCategory) &&
      c.lat !== null &&
      c.lng !== null,
  );
  useEffect(() => {
    fetchCommunityExperiences()
      .then((rows) => {
        setCommunityItems(rows);
        const linked = linkedCommunity ? rows.find((r) => r.id === linkedCommunity) : undefined;
        if (linked && linked.lat !== null && linked.lng !== null)
          setFocus([linked.lat, linked.lng]);
      })
      .catch(() =>
        toast.error(
          pt
            ? "Não foi possível carregar as experiências comunitárias."
            : "Couldn't load community experiences.",
        ),
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkedCommunity]);

  useEffect(() => {
    if (!userId) {
      setVisited(new Set());
      return;
    }
    fetchMyVisits(userId)
      .then(setVisited)
      .catch(() =>
        toast.error(pt ? "Não foi possível carregar as visitas." : "Couldn't load your visits."),
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const isVisited = (id: string) => visited.has(id);

  const locateMe = async () => {
    setLocating(true);
    const r = await locateDevice();
    setLocating(false);
    if (!r.ok) {
      toast.error(locateErrorText(r.reason, lang));
      return;
    }
    const c: [number, number] = [r.lat, r.lng];
    setOrigin(c);
    setFocus(c);
  };

  const showDetails = (d: Destination) => {
    setSelected(d);
    setDirectionsOpen(false);
    setTimeout(
      () =>
        detailRef.current?.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "auto"
            : "smooth",
          block: "start",
        }),
      50,
    );
  };

  const openDirections = (d: Destination) => {
    setSelected(d);
    if (!hasValidCoords(d.coords)) {
      toast.error(
        pt
          ? "Este local ainda não tem coordenadas disponíveis."
          : "This place has no coordinates yet.",
      );
      return;
    }
    setDirectionsOpen(true);
    setTimeout(
      () =>
        detailRef.current?.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "auto"
            : "smooth",
          block: "start",
        }),
      50,
    );
  };

  const toggleVisit = async (d: Destination) => {
    if (!requireAccount(pt ? "marcar como visitado" : "mark as visited")) return;
    if (!userId) return;
    const was = isVisited(d.id);
    setSavingVisit(true);
    try {
      if (was) await removeVisit(userId, d.id);
      else await addVisit(userId, d.id);
      setVisited((prev) => {
        const next = new Set(prev);
        if (was) next.delete(d.id);
        else next.add(d.id);
        return next;
      });
      toast.success(
        was
          ? pt
            ? "Visita removida"
            : "Visit removed"
          : pt
            ? "Marcado como visitado"
            : "Marked as visited",
        { description: d.name },
      );
    } catch {
      toast.error(pt ? "Não foi possível guardar. Tenta novamente." : "Couldn't save. Try again.");
    } finally {
      setSavingVisit(false);
    }
  };

  const mapBox = useWhenVisible<HTMLDivElement>();

  const MAP_PLACEHOLDER = (
    <div className="h-full w-full flex items-center justify-center bg-muted">
      <div className="eyebrow animate-pulse text-muted-foreground">
        {lang === "pt" ? "A carregar mapa..." : "Loading map..."}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <nav className="sticky top-0 z-40 border-b bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <AppSidebar />
            <BackButton fallback="auto" showLabel />
          </div>
          <ExploreLinks />
          <div className="flex items-center gap-1">
            <NotificationsBell />
            <ThemeToggle />
            <LanguageToggle />
            <UserMenu />
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <div className="grid lg:grid-cols-[21rem_minmax(0,1fr)] gap-4 lg:gap-6">
          <aside
            className="contents lg:flex lg:flex-col lg:max-h-[760px] lg:min-w-0 lg:overflow-auto"
            aria-label={pt ? "Filtros e resultados do mapa" : "Map filters and results"}
          >
            <div className="lg:border-b border-border lg:pb-4">
              <p className="eyebrow text-primary">
                {pt ? "Atlas · 11 províncias" : "Atlas · 11 provinces"}
              </p>
              <h1 className="mt-2 text-3xl leading-tight">
                {pt ? "Explora por " : "Explore by "}
                <span className="accent-word text-primary">{pt ? "província" : "province"}</span>
              </h1>
              <p className="text-sm text-muted-foreground mt-2">{t("mapSub")}</p>
            </div>

            {/* Layers */}
            <div
              className="order-2 border-b border-border pb-3 space-y-1 lg:order-none lg:py-3"
              aria-label={pt ? "Legenda do mapa" : "Map legend"}
              role="group"
            >
              <p className="eyebrow text-muted-foreground">{pt ? "Camadas" : "Layers"}</p>
              <button
                type="button"
                role="switch"
                aria-checked={showDestinations}
                onClick={() => setShowDestinations((v) => !v)}
                className="flex w-full min-h-11 items-center gap-3 rounded-sm px-1 text-left text-sm hover:bg-muted"
              >
                <span
                  aria-hidden
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${showDestinations ? "border-primary bg-primary" : "border-input bg-muted"}`}
                >
                  <span
                    className={`size-3.5 rounded-full transition-transform ${showDestinations ? "translate-x-4 bg-primary-foreground" : "translate-x-0.5 bg-muted-foreground"}`}
                  />
                </span>
                <span className="flex-1 min-w-0">
                  {pt ? "Destinos" : "Destinations"}
                  <span className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="size-2.5 rounded-full bg-secondary" aria-hidden />
                    <span className="size-2.5 rounded-full bg-primary" aria-hidden />
                    {pt ? "selecionado" : "selected"}
                  </span>
                </span>
              </button>
              <button
                type="button"
                role="switch"
                aria-checked={showCommunity}
                onClick={() => setShowCommunity((v) => !v)}
                className="flex w-full min-h-11 items-center gap-3 rounded-sm px-1 text-left text-sm hover:bg-muted"
              >
                <span
                  aria-hidden
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${showCommunity ? "border-primary bg-primary" : "border-input bg-muted"}`}
                >
                  <span
                    className={`size-3.5 rounded-full transition-transform ${showCommunity ? "translate-x-4 bg-primary-foreground" : "translate-x-0.5 bg-muted-foreground"}`}
                  />
                </span>
                <span className="flex-1 min-w-0">
                  {pt ? "Experiências Comunitárias" : "Community Experiences"}
                  <span className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="size-2.5 rotate-45 rounded-[2px] bg-secondary" aria-hidden />
                    <span className="font-mono tabular-nums">{filteredCommunity.length}</span>
                  </span>
                </span>
              </button>
              <p className="flex items-center gap-2 px-1 text-xs text-muted-foreground">
                <span
                  className="size-2.5 rounded-sm border border-dashed border-input"
                  aria-hidden
                />
                {pt
                  ? "Negócios: ainda sem coordenadas registadas"
                  : "Businesses: no coordinates registered yet"}
              </p>
            </div>

            {/* Community categories */}
            <div className="order-3 border-b border-border pb-4 lg:order-none lg:py-3">
              <p className="eyebrow text-muted-foreground mb-2">{pt ? "Categoria" : "Category"}</p>
              <div
                className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-2"
                role="group"
                aria-label={
                  pt ? "Categoria das experiências comunitárias" : "Community experience category"
                }
              >
                {COMMUNITY_CATEGORIES.map((c) => {
                  const active = communityCategory === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setCommunityCategory(c.id);
                        setShowCommunity(true);
                        navigate({
                          to: "/map",
                          search: (prev) => ({
                            ...prev,
                            category: c.id === "all" ? undefined : c.id,
                          }),
                          replace: true,
                        });
                      }}
                      className={`flex min-h-11 items-center gap-2 rounded-sm border px-2.5 text-left text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${active ? "border-primary bg-muted font-semibold text-foreground" : "border-border text-muted-foreground hover:border-input hover:text-foreground"}`}
                    >
                      <span
                        aria-hidden
                        className={`size-1.5 shrink-0 rounded-full ${active ? "bg-primary" : "bg-transparent"}`}
                      />
                      <InterestIcon id={c.id} />
                      <span>{c.label[lang]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Results */}
            <div className="order-4 flex items-center justify-between gap-2 lg:order-none lg:pt-4 lg:pb-2">
              <h2 className="eyebrow text-muted-foreground">
                <span className="font-mono tabular-nums">{visibleDestinations.length}</span>{" "}
                {lang === "pt" ? "destinos" : "destinations"}
              </h2>
              {hasProvincePrefs && (
                <button
                  onClick={() => mapFilters.set((cur) => ({ onlyMine: !cur.onlyMine }))}
                  className="min-h-11 text-xs text-primary hover:underline"
                >
                  {showAllDestinations
                    ? lang === "pt"
                      ? "Só o meu destino"
                      : "Only my destination"
                    : lang === "pt"
                      ? "Ver todos"
                      : "Show all"}
                </button>
              )}
            </div>
            <div className="order-5 lg:order-none lg:overflow-y-auto lg:min-h-36 lg:flex-1 p-1">
              {loadingDestinations && (
                <p className="px-3 py-4 text-sm text-muted-foreground animate-pulse">
                  {lang === "pt" ? "A carregar destinos..." : "Loading destinations..."}
                </p>
              )}
              {destinationsError && (
                <div className="px-3 py-4 space-y-3">
                  <p className="text-sm text-muted-foreground">
                    {lang === "pt"
                      ? "Não foi possível carregar os destinos. Verifica a ligação e tenta novamente."
                      : "We couldn't load the destinations. Check your connection and try again."}
                  </p>
                  <Button size="sm" variant="outline" onClick={() => void reload()}>
                    {lang === "pt" ? "Tentar novamente" : "Try again"}
                  </Button>
                </div>
              )}
              {isEmpty && (
                <p className="px-3 py-4 text-sm text-muted-foreground">
                  {lang === "pt"
                    ? "Ainda não existem destinos disponíveis."
                    : "No destinations available yet."}
                </p>
              )}
              <ul className="divide-y divide-border">
                {visibleDestinations.map((d, i) => {
                  const isSel = selected?.id === d.id;
                  return (
                    <motion.li key={d.id} initial={false} animate={{ opacity: 1, x: 0 }}>
                      <button
                        type="button"
                        aria-pressed={isSel}
                        aria-label={d.name}
                        onClick={() => {
                          setSelected(d);
                          if (hasValidCoords(d.coords)) setFocus(d.coords);
                        }}
                        className={`flex w-full text-left cursor-pointer gap-3 rounded-sm border-l-2 p-3 focus-visible:-outline-offset-2 transition-colors ${isSel ? "border-primary bg-muted" : "border-transparent hover:bg-muted"}`}
                      >
                        {/* The first row is in the first screen on phones: load it at once. */}
                        <img
                          loading={i === 0 ? "eager" : "lazy"}
                          fetchPriority={i === 0 ? "high" : "auto"}
                          decoding="async"
                          src={d.thumbnail}
                          alt={d.name}
                          className="size-14 shrink-0 rounded-sm object-cover"
                        />
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold truncate">{d.name}</h3>
                          <p className="text-xs text-muted-foreground truncate">{d.region[lang]}</p>
                          {hasValidCoords(d.coords) && (
                            <p className="font-mono tabular-nums text-xs text-muted-foreground mt-0.5">
                              {formatCoords(d.coords[0], d.coords[1])}
                            </p>
                          )}
                          <p className="text-sm text-muted-foreground line-clamp-1 mt-1">
                            {d.description[lang]}
                          </p>
                          {isVisited(d.id) && (
                            <Badge className="mt-1.5 text-[10px] px-1.5 py-0 bg-success text-success-foreground">
                              <Check className="size-2.5 mr-1" />
                              {pt ? "Visitado" : "Visited"}
                            </Badge>
                          )}
                        </div>
                      </button>
                    </motion.li>
                  );
                })}
              </ul>
            </div>
          </aside>

          {/* Map stage */}
          <div
            ref={mapBox.ref}
            className="hud-frame relative order-1 overflow-hidden rounded-lg border border-border bg-card p-1.5 h-[clamp(19rem,50svh,30rem)] lg:order-none lg:h-[760px]"
          >
            <div className="relative h-full w-full overflow-hidden rounded-sm">
              <p className="eyebrow pointer-events-none absolute top-3 right-3 z-[500] rounded-sm border border-border bg-card/90 px-2 py-1 text-muted-foreground">
                {t("mapTitle")}
                <span className="hidden sm:inline"> · Leaflet · OSM</span>
              </p>
              <Button
                variant="outline"
                onClick={() => void locateMe()}
                disabled={locating}
                className="absolute bottom-4 left-4 z-[500] min-h-11 bg-card"
              >
                {locating ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <LocateFixed className="size-4" />
                )}
                {locating
                  ? pt
                    ? "A localizar..."
                    : "Locating..."
                  : origin
                    ? pt
                      ? "Atualizar localização"
                      : "Update location"
                    : pt
                      ? "A minha localização"
                      : "My location"}
              </Button>
              {/* Leaflet needs the browser: the server sends the placeholder (same size), and the map
                  loads once its box is on screen and the page has painted. */}
              <ClientOnly fallback={MAP_PLACEHOLDER}>
                {!mapBox.ready ? (
                  MAP_PLACEHOLDER
                ) : (
                  <Suspense fallback={MAP_PLACEHOLDER}>
                    <InteractiveMap
                      destinations={showDestinations ? mappable : []}
                      community={showCommunity ? filteredCommunity : []}
                      highlightCommunityId={selectedCommunityId}
                      onSelectCommunity={(c) => setSelectedCommunityId(c.id)}
                      onOpenCommunity={(c) =>
                        navigate({ to: "/community-experiences", search: { open: c.id } })
                      }
                      selectedId={selected?.id ?? null}
                      onPick={(d) => {
                        setSelected(d);
                        setDirectionsOpen(false);
                      }}
                      onSelect={showDetails}
                      onDirections={openDirections}
                      origin={origin}
                      visitedIds={visited}
                      focus={focus}
                    />
                  </Suspense>
                )}
              </ClientOnly>
            </div>
          </div>
        </div>

        {/* Selected detail */}
        {selected && (
          <motion.div
            ref={detailRef}
            key={selected.id}
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6"
          >
            <div className="overflow-hidden rounded-lg border border-border bg-card">
              <div className="grid md:grid-cols-2">
                <div className="relative">
                  <img
                    src={selected.image}
                    alt={selected.name}
                    className="w-full h-64 md:h-full object-cover"
                  />
                  <PhotoCredit src={selected.image} />
                  <div className="absolute top-3 right-3">
                    <FavoriteButton itemId={selected.slug} itemType="place" size="md" />
                  </div>
                </div>
                <div className="p-6">
                  <p className="eyebrow text-primary">{selected.region[lang]}</p>
                  {hasValidCoords(selected.coords) && (
                    <p className="font-mono tabular-nums text-xs text-muted-foreground mt-1">
                      {formatCoords(selected.coords[0], selected.coords[1])}
                    </p>
                  )}
                  <h2 className="text-2xl mt-2">{selected.name}</h2>
                  <p className="text-muted-foreground mt-2">{selected.description[lang]}</p>

                  <div className="mt-4">
                    <p className="eyebrow text-muted-foreground mb-2">
                      {lang === "pt" ? "Destaques" : "Highlights"}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {selected.highlights.map((h, i) => (
                        <Badge key={i} variant="outline">
                          {h[lang]}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <Button
                      onClick={() => void toggleVisit(selected)}
                      disabled={savingVisit}
                      variant={isVisited(selected.id) ? "outline" : "default"}
                    >
                      {savingVisit ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : isVisited(selected.id) ? (
                        <Undo2 className="size-4" />
                      ) : (
                        <Check className="size-4" />
                      )}
                      {isVisited(selected.id)
                        ? pt
                          ? "Desmarcar visita"
                          : "Unmark visit"
                        : pt
                          ? "Marcar como visitado"
                          : "Mark as visited"}
                    </Button>
                    <Button variant="outline" onClick={() => openDirections(selected)}>
                      <Navigation className="size-4" /> {pt ? "Como chegar" : "Get directions"}
                    </Button>
                    <Button variant="outline" onClick={() => navigate({ to: "/experiences" })}>
                      {pt ? "Ver atividades" : "See activities"}
                    </Button>
                    {selected.province && (
                      <Button
                        variant="outline"
                        onClick={() =>
                          navigate({ to: "/itineraries", search: { province: selected.province } })
                        }
                      >
                        <RouteIcon className="size-4" />{" "}
                        {pt ? "Roteiros desta província" : "Itineraries in this province"}
                      </Button>
                    )}
                  </div>

                  {directionsOpen && hasValidCoords(selected.coords) && (
                    <div className="mt-6 rounded-lg border border-border bg-muted p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-semibold flex items-center gap-2">
                          <Navigation className="size-4 text-primary" />{" "}
                          {pt ? "Abrir direções em" : "Open directions in"}
                        </h3>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDirectionsOpen(false)}
                          aria-label={pt ? "Fechar" : "Close"}
                        >
                          <X className="size-4" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {(() => {
                          const u = directionsUrls(selected.coords);
                          return (
                            [
                              ["Google Maps", u.google],
                              ["Apple Maps", u.apple],
                              ["Waze", u.waze],
                            ] as const
                          ).map(([label, href]) => (
                            <Button key={label} asChild variant="outline" className="bg-card">
                              <a href={href} target="_blank" rel="noopener noreferrer">
                                <ExternalLink className="size-4" /> {label}
                              </a>
                            </Button>
                          ));
                        })()}
                      </div>
                      <p className="text-xs text-muted-foreground mt-3">
                        {pt
                          ? "As direções abrem na aplicação de mapas do teu dispositivo."
                          : "Directions open in your device's maps app."}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}
