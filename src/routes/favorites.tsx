import { useMemo, useState } from "react";
import { requireAuthenticatedUser } from "@/lib/auth";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bookmark,
  MapPin,
  Heart,
  Compass,
  Search,
  Grid,
  List,
  Trash2,
  Share2,
  Clock,
  DollarSign,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { LanguageToggle } from "@/components/LanguageToggle";
import { UserMenu } from "@/components/UserMenu";
import { ThemeToggle } from "@/components/ThemeToggle";
import { NotificationsBell } from "@/components/NotificationsBell";
import { AppSidebar } from "@/components/AppSidebar";
import { useLang } from "@/contexts/LanguageContext";
import { useFavorites, type FavoriteItem, type FavoriteType } from "@/contexts/FavoritesContext";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { formatPrice } from "@/lib/price";
import { BackButton } from "@/components/BackButton";

export const Route = createFileRoute("/favorites")({
  head: () => ({
    meta: [
      { title: "Meus Favoritos — Rovuma GO" },
      {
        name: "description",
        content: "Tudo o que guardaste para explorar depois em Moçambique.",
      },
      { property: "og:title", content: "Meus Favoritos — Rovuma GO" },
      {
        property: "og:description",
        content: "Tudo o que guardaste para explorar depois em Moçambique.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  ssr: false,
  beforeLoad: requireAuthenticatedUser,
  component: FavoritesPage,
});

type TabFilter = "all" | FavoriteType;

const TABS: { id: TabFilter; pt: string; en: string; icon: typeof Bookmark }[] = [
  { id: "all", pt: "Todos", en: "All", icon: Bookmark },
  { id: "place", pt: "Locais", en: "Places", icon: MapPin },
  { id: "experience", pt: "Experiências", en: "Experiences", icon: Heart },
  { id: "itinerary", pt: "Roteiros", en: "Itineraries", icon: Compass },
];

function FavoritesPage() {
  const { lang } = useLang();
  const navigate = useNavigate();
  const { favorites, removeFavorite, loading, error } = useFavorites();
  const [tab, setTab] = useState<TabFilter>("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const c: Record<TabFilter, number> = {
      all: favorites.length,
      place: 0,
      experience: 0,
      itinerary: 0,
    };
    favorites.forEach((f) => {
      c[f.type] = (c[f.type] ?? 0) + 1;
    });
    return c;
  }, [favorites]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return favorites
      .filter((f) => tab === "all" || f.type === tab)
      .filter((f) => {
        if (!q) return true;
        const title =
          (typeof f.data?.title === "object" ? f.data.title[lang] : f.data?.title) ??
          f.data?.name ??
          "";
        return String(title).toLowerCase().includes(q);
      })
      .sort((a, b) => (a.savedDate < b.savedDate ? 1 : -1));
  }, [favorites, tab, query, lang]);

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString(lang === "pt" ? "pt-PT" : "en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const handleRemove = async (id: string, type: FavoriteType) => {
    try {
      await removeFavorite(type, id);
      toast.success(lang === "pt" ? "Removido dos favoritos" : "Removed from favorites");
    } catch {
      // The context reverted the change and showed the error.
    }
  };

  const handleOpen = (item: (typeof favorites)[number]) => {
    switch (item.type) {
      case "place":
        navigate({ to: "/map" });
        break;
      case "experience":
        navigate({ to: "/experience/$id", params: { id: item.id } });
        break;
      case "itinerary":
        navigate({ to: "/itinerary/$id", params: { id: item.id } });
        break;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <AppSidebar />
            <BackButton fallback="/dashboard" />
            <div className="min-w-0">
              <p className="eyebrow text-primary hidden sm:block">
                {lang === "pt" ? "A minha casa · Favoritos" : "My home · Favourites"}
              </p>
              <h1 className="text-lg sm:text-2xl font-bold flex items-center gap-2 truncate">
                <Bookmark className="size-5 sm:size-6 text-primary" aria-hidden="true" />
                {lang === "pt" ? "Meus Favoritos" : "My Favorites"}
              </h1>
              <p className="text-xs text-muted-foreground hidden sm:block">
                {lang === "pt"
                  ? "Tudo o que guardaste para explorar depois"
                  : "Everything you saved to explore later"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden sm:block px-3 py-1.5 border border-border rounded-full">
              <span className="font-mono tabular-nums text-sm font-semibold">
                {favorites.length} {lang === "pt" ? "itens" : "items"}
              </span>
            </div>
            <NotificationsBell />
            <ThemeToggle />
            <LanguageToggle />
            <UserMenu />
          </div>
        </div>
      </header>

      {/* Filter bar */}
      <div className="sticky top-[57px] sm:top-[73px] z-40 border-b bg-background/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 space-y-3">
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-thin">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              const count = counts[t.id];
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-muted/70",
                  )}
                >
                  <Icon className="size-4" />
                  {lang === "pt" ? t.pt : t.en}
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded-full font-mono text-[10px] font-bold tabular-nums",
                      active ? "bg-primary-foreground/20" : "bg-background",
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder={lang === "pt" ? "Pesquisar favoritos…" : "Search favorites…"}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-9 h-9"
              />
            </div>
            <div className="flex gap-1 rounded-md border border-border p-0.5">
              <button
                onClick={() => setView("grid")}
                className={cn(
                  "p-1.5 rounded-md transition-colors",
                  view === "grid"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted",
                )}
                aria-label={lang === "pt" ? "Vista em grelha" : "Grid view"}
                aria-pressed={view === "grid"}
              >
                <Grid className="size-4" />
              </button>
              <button
                onClick={() => setView("list")}
                className={cn(
                  "p-1.5 rounded-md transition-colors",
                  view === "list"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted",
                )}
                aria-label={lang === "pt" ? "Vista em lista" : "List view"}
                aria-pressed={view === "list"}
              >
                <List className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5" aria-busy="true">
            {[0, 1, 2].map((k) => (
              <div key={k} className="h-72 rounded-lg border border-border bg-card animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <p role="alert" className="text-center py-20 text-muted-foreground">
            {lang === "pt"
              ? "Não foi possível carregar os teus favoritos. Tenta novamente mais tarde."
              : "Couldn't load your favourites. Please try again later."}
          </p>
        ) : filtered.length === 0 ? (
          <EmptyState lang={lang} onAction={() => navigate({ to: "/dashboard" })} />
        ) : (
          <div
            className={
              view === "grid" ? "grid sm:grid-cols-2 lg:grid-cols-3 gap-5" : "flex flex-col gap-3"
            }
          >
            <AnimatePresence mode="popLayout">
              {filtered.map((f, i) => (
                <motion.div
                  key={`${f.type}:${f.id}`}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: i * 0.03 }}
                >
                  <FavoriteCard
                    item={f}
                    view={view}
                    lang={lang}
                    onRemove={() => handleRemove(f.id, f.type)}
                    onOpen={() => handleOpen(f)}
                    formatDate={fmtDate}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </main>
    </div>
  );
}

function EmptyState({ lang, onAction }: { lang: "pt" | "en"; onAction: () => void }) {
  return (
    <div className="texture-topo rounded-lg border border-border text-center py-20 px-4">
      <div className="inline-flex p-5 rounded-full border border-border bg-card mb-5">
        <Bookmark className="size-14 text-muted-foreground" aria-hidden="true" />
      </div>
      <h3 className="text-2xl font-bold mb-2">
        {lang === "pt" ? "Nenhum favorito ainda" : "No favorites yet"}
      </h3>
      <p className="text-muted-foreground mb-6 max-w-md mx-auto">
        {lang === "pt"
          ? "Começa a guardar locais, experiências e roteiros para os encontrares aqui."
          : "Start saving places, experiences and itineraries to find them here."}
      </p>
      <Button onClick={onAction} className="">
        {lang === "pt" ? "Explorar agora" : "Explore now"}
      </Button>
    </div>
  );
}

function FavoriteCard({
  item,
  view,
  lang,
  onRemove,
  onOpen,
  formatDate,
}: {
  item: FavoriteItem;
  view: "grid" | "list";
  lang: "pt" | "en";
  onRemove: () => void;
  onOpen: () => void;
  formatDate: (s: string) => string;
}) {
  const d = item.data;
  const title = d.unavailable
    ? lang === "pt"
      ? "Item já não disponível"
      : "Item no longer available"
    : ((d.title && typeof d.title === "object" ? d.title[lang] : d.title) ?? d.name ?? "—");
  const description = d.unavailable
    ? lang === "pt"
      ? "Foi removido ou deixou de ser público. Podes retirá-lo dos favoritos."
      : "It was removed or is no longer public. You can remove it from your favourites."
    : ((d.description && typeof d.description === "object" ? d.description[lang] : d.description) ??
      "");
  const image = d.image ?? "";
  const location = d.location ?? d.region?.[lang] ?? "";
  const duration = d.durationDays ? `${d.durationDays} ${lang === "pt" ? "dias" : "days"}` : null;

  const typeLabel =
    item.type === "place"
      ? lang === "pt"
        ? "Local"
        : "Place"
      : item.type === "experience"
        ? lang === "pt"
          ? "Experiência"
          : "Experience"
        : lang === "pt"
          ? "Roteiro"
          : "Itinerary";

  const typeColor: Record<FavoriteType, string> = {
    place: "border-border text-muted-foreground",
    experience: "border-border text-muted-foreground",
    itinerary: "border-border text-muted-foreground",
  };

  if (view === "list") {
    return (
      <Card className="p-3 sm:p-4 flex gap-4 rounded-lg border-border shadow-none hover:border-primary transition-colors">
        {image && (
          <img
            loading="lazy"
            decoding="async"
            src={image}
            alt={title}
            className="size-20 sm:size-24 rounded-md object-cover shrink-0"
          />
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <Badge
              variant="outline"
              className={cn(typeColor[item.type], "eyebrow text-[10px] bg-transparent")}
            >
              {typeLabel}
            </Badge>
            <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
              {formatDate(item.savedDate)}
            </span>
          </div>
          <h3 className="font-bold truncate">{title}</h3>
          {location && (
            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
              <MapPin className="size-3" />
              {location}
            </p>
          )}
          {description && (
            <p className="text-sm text-muted-foreground line-clamp-1 mt-1">{description}</p>
          )}
        </div>
        <div className="flex flex-col gap-1 shrink-0">
          <Button size="sm" onClick={onOpen} disabled={d.unavailable}>
            {lang === "pt" ? "Abrir" : "Open"}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={onRemove}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            aria-label={lang === "pt" ? "Remover dos favoritos" : "Remove from favorites"}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden rounded-lg border-border shadow-none hover:border-primary transition-colors h-full flex flex-col">
      {image && (
        <div className="relative h-44 overflow-hidden">
          <img
            loading="lazy"
            decoding="async"
            src={image}
            alt={title}
            className="w-full h-full object-cover"
          />
          <div className="absolute top-3 left-3">
            <span className="eyebrow rounded-sm bg-black/55 px-2 py-1 text-[10px] text-white">
              {typeLabel}
            </span>
          </div>
          <div className="absolute top-3 right-3">
            <div className="size-8 bg-black/55 rounded-full flex items-center justify-center">
              <Bookmark className="size-4 text-white fill-white" aria-hidden="true" />
            </div>
          </div>
        </div>
      )}
      <div className="p-5 flex-1 flex flex-col">
        {!image && <p className="eyebrow text-muted-foreground mb-1">{typeLabel}</p>}
        <h3 className="font-bold text-lg leading-tight">{title}</h3>
        {location && (
          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
            <MapPin className="size-3" />
            {location}
          </p>
        )}
        <div className="flex items-center gap-3 text-xs text-muted-foreground mt-2">
          {duration && (
            <span className="flex items-center gap-1">
              <Clock className="size-3" />
              {duration}
            </span>
          )}
          {typeof d.priceMzn === "number" && (
            <span className="flex items-center gap-1 font-mono tabular-nums">
              <DollarSign className="size-3" aria-hidden="true" />
              {formatPrice(d.priceMzn, lang)}
            </span>
          )}
        </div>
        {description && (
          <p className="text-sm text-muted-foreground line-clamp-3 mt-3 flex-1">{description}</p>
        )}
        <p className="eyebrow text-[11px] text-muted-foreground mt-3 tabular-nums">
          {lang === "pt" ? "Guardado em" : "Saved on"} {formatDate(item.savedDate)}
        </p>
        <div className="flex items-center gap-2 mt-4 pt-4 border-t border-border">
          <Button onClick={onOpen} className="flex-1" disabled={d.unavailable}>
            {lang === "pt" ? "Abrir" : "Open"}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              navigator.clipboard?.writeText(`${title}`);
              toast.success(lang === "pt" ? "Copiado" : "Copied");
            }}
            aria-label={lang === "pt" ? "Copiar título" : "Copy title"}
          >
            <Share2 className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onRemove}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            aria-label={lang === "pt" ? "Remover dos favoritos" : "Remove from favorites"}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
