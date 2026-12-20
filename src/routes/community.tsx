import { createFileRoute, Link } from "@tanstack/react-router";
import { BackButton } from "@/components/BackButton";
import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageSquare,
  PlusCircle,
  ThumbsUp,
  ThumbsDown,
  Send,
  X,
  Shield,
  Search,
  Flag,
  Pencil,
  Trash2,
  Loader2,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";

import { AppSidebar } from "@/components/AppSidebar";
import { LanguageToggle } from "@/components/LanguageToggle";
import { UserMenu } from "@/components/UserMenu";
import { ThemeToggle } from "@/components/ThemeToggle";
import { NotificationsBell } from "@/components/NotificationsBell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useLang } from "@/contexts/LanguageContext";
import { useConfirm } from "@/components/ConfirmDialog";
import { useAuth } from "@/contexts/AuthContext";
import { useAuthGate } from "@/contexts/AuthGateContext";
import { fetchProvinces, type Province } from "@/lib/provinces";
import { fetchDestinations, type Destination } from "@/lib/destinations";
import { fetchExperiences, type Experience } from "@/lib/experiences";
import { fetchPublicRoutes, type ItineraryRoute } from "@/lib/routes";
import {
  createCommunityPost,
  deleteCommunityPost,
  fetchCommunityCategories,
  fetchCommunityFeed,
  toggleReaction,
  updateCommunityPost,
  type CommunityCategory,
  type CommunityPost,
  type CommunitySort,
  type ReactionValue,
} from "@/lib/community";

// Shown only after a tap (write, edit, report), so they stay out of the first load.
const PostEditor = lazy(() =>
  import("@/components/CommunityPostEditor").then((m) => ({ default: m.PostEditor })),
);
const ReportDialog = lazy(() =>
  import("@/components/ReportDialog").then((m) => ({ default: m.ReportDialog })),
);

export const Route = createFileRoute("/community")({
  head: () => ({
    meta: [
      { title: "Comunidade — Rovuma GO" },
      {
        name: "description",
        content: "Partilha a tua experiência em Moçambique com a comunidade Rovuma GO.",
      },
      { property: "og:title", content: "Comunidade — Rovuma GO" },
      {
        property: "og:description",
        content: "Partilha a tua experiência em Moçambique com a comunidade Rovuma GO.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CommunityPage,
});

function CommunityPage() {
  const { t, lang } = useLang();
  const [askConfirm, confirmDialog] = useConfirm();
  const { user, authUser, isAdmin } = useAuth();
  const { requireAccount } = useAuthGate();
  const pt = lang === "pt";

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [categories, setCategories] = useState<CommunityCategory[]>([]);
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [routes, setRoutes] = useState<ItineraryRoute[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [provinceId, setProvinceId] = useState<string | null>(null);
  const [sort, setSort] = useState<CommunitySort>("recent");

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<CommunityPost | null>(null);
  const [reporting, setReporting] = useState<CommunityPost | null>(null);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setPosts(await fetchCommunityFeed({ search, categoryId, provinceId, sort }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "load-failed");
    } finally {
      setLoading(false);
    }
  }, [search, categoryId, provinceId, sort]);

  useEffect(() => {
    void (async () => {
      try {
        const [cats, provs] = await Promise.all([fetchCommunityCategories(), fetchProvinces()]);
        setCategories(cats);
        setProvinces(provs);
      } catch {
        /* filters degrade gracefully */
      }
    })();
  }, []);

  // Selectable real entities for the optional relations in the editor.
  useEffect(() => {
    if (!editorOpen) return;
    void (async () => {
      try {
        const [dest, exps, rts] = await Promise.all([
          fetchDestinations(),
          fetchExperiences(),
          fetchPublicRoutes(),
        ]);
        setDestinations(dest);
        setExperiences(exps);
        setRoutes(rts);
      } catch {
        /* optional relations stay empty */
      }
    })();
  }, [editorOpen]);

  useEffect(() => {
    const timer = setTimeout(() => void loadFeed(), search ? 350 : 0);
    return () => clearTimeout(timer);
  }, [loadFeed, search]);

  const openNew = () => {
    if (!requireAccount(pt ? "publicar na comunidade" : "post in the community")) return;
    setEditing(null);
    setEditorOpen(true);
  };

  const openEdit = (post: CommunityPost) => {
    setEditing(post);
    setEditorOpen(true);
  };

  const handleReaction = async (post: CommunityPost, value: ReactionValue) => {
    if (!requireAccount(pt ? "reagir a publicações" : "react to posts")) return;
    try {
      const next = await toggleReaction(post.id, value);
      setPosts((arr) =>
        arr.map((p) => {
          if (p.id !== post.id) return p;
          let { likes, dislikes } = p;
          if (p.myReaction === "like") likes -= 1;
          if (p.myReaction === "dislike") dislikes -= 1;
          if (next === "like") likes += 1;
          if (next === "dislike") dislikes += 1;
          return { ...p, likes, dislikes, myReaction: next };
        }),
      );
    } catch {
      toast.error(pt ? "Não foi possível registar a reação." : "Could not save the reaction.");
    }
  };

  const handleDelete = async (post: CommunityPost) => {
    if (
      !(await askConfirm({
        title: t("communityDeleteConfirm"),
        confirmLabel: t("communityDelete"),
        destructive: true,
      }))
    )
      return;
    try {
      await deleteCommunityPost(post.id);
      setPosts((arr) => arr.filter((p) => p.id !== post.id));
      toast.success(t("communityPostDeleted"));
    } catch {
      toast.error(pt ? "Não foi possível eliminar." : "Could not delete.");
    }
  };

  const openReport = (post: CommunityPost) => {
    if (!requireAccount(pt ? "denunciar publicações" : "report posts")) return;
    setReporting(post);
  };

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString(pt ? "pt-PT" : "en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const initials = (name: string) =>
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() ?? "")
      .join("");

  const totalLikes = useMemo(() => posts.reduce((s, p) => s + p.likes, 0), [posts]);

  return (
    <div className="min-h-screen bg-background">
      {confirmDialog}
      <motion.header
        initial={false}
        animate={{ y: 0, opacity: 1 }}
        className="sticky top-0 z-40 bg-background border-b border-border"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <AppSidebar />
            <BackButton fallback="auto" />
            <div className="min-w-0">
              <h1 className="font-bold text-base sm:text-lg truncate">
                <span className="hidden sm:inline">{t("communityTitle")}</span>
                <span className="sm:hidden">{pt ? "Comunidade" : "Community"}</span>
              </h1>
              <p className="hidden sm:block text-xs text-muted-foreground truncate">
                {t("communitySubtitle")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <NotificationsBell />
            <ThemeToggle />
            <LanguageToggle />
            <UserMenu />
            {user && (
              <div className="hidden sm:flex size-9 rounded-full bg-primary text-primary-foreground items-center justify-center font-bold text-sm">
                {user.displayName.charAt(0)}
              </div>
            )}
          </div>
        </div>
      </motion.header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-5">
        {/* Hero */}
        {/* Largest element of the page: shown at once (no entrance fade) so it paints with the first render. */}
        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          className="border-b border-border pb-5"
        >
          <div className="max-w-3xl">
            <p className="eyebrow text-primary flex items-center gap-2">
              <MessageSquare className="size-4" aria-hidden="true" />
              {pt ? "Comunidade" : "Community"}
            </p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold">
              {pt ? "Relatos de viagem" : "Travel stories"}
            </h2>
            <p className="mt-3 text-muted-foreground">{t("yourVoiceSub")}</p>
            <div className="mt-4 flex flex-wrap gap-x-8 gap-y-3 text-sm">
              <Stat value={String(posts.length)} label={t("messagesShared")} />
              <Stat value={String(totalLikes)} label={t("communityLike")} />
            </div>
          </div>
        </motion.div>

        {/* Privacy + CTA */}
        <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
          <div className="flex items-center gap-3 text-sm text-muted-foreground flex-1">
            <Shield className="size-4 text-primary shrink-0" />
            <span>{t("privacyNote")}</span>
          </div>
          <motion.div>
            <Button onClick={openNew} className="min-h-11 max-sm:w-full">
              <PlusCircle className="mr-2 size-5" />
              {t("communityNewPost")}
            </Button>
          </motion.div>
        </div>

        {/* Search + filters */}
        <div className="space-y-3">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label={t("communitySearch")}
              placeholder={t("communitySearch")}
              className="pl-9 bg-card"
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <div className="flex gap-2 overflow-x-auto p-1">
              {[
                { id: null as string | null, label: t("allCategories") },
                ...categories.map((c) => ({ id: c.id, label: c.name[lang] })),
              ].map((c) => (
                <button
                  key={c.id ?? "all"}
                  onClick={() => setCategoryId(c.id)}
                  aria-pressed={categoryId === c.id}
                  className={`shrink-0 min-h-11 px-3 py-2 rounded-md border text-sm font-medium transition-colors ${
                    categoryId === c.id
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card border border-border text-foreground hover:bg-muted"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <select
                value={provinceId ?? ""}
                onChange={(e) => setProvinceId(e.target.value || null)}
                className="h-11 max-w-full rounded-md border border-input bg-card px-3 text-sm"
                aria-label={t("communityAllProvinces")}
              >
                <option value="">{t("communityAllProvinces")}</option>
                {provinces.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name[lang]}
                  </option>
                ))}
              </select>
              <div className="flex gap-1 bg-card border border-border rounded-md p-1">
                {(
                  [
                    { k: "recent", l: t("mostRecent") },
                    { k: "popular", l: t("communityMostPopular") },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.k}
                    onClick={() => setSort(s.k)}
                    aria-pressed={sort === s.k}
                    className={`min-h-9 px-3 py-1.5 rounded-sm text-sm font-medium transition ${
                      sort === s.k
                        ? "bg-foreground text-background"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {s.l}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Feed */}
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" /> {t("communityLoading")}
          </div>
        ) : error ? (
          <Card className="p-8 text-center text-sm text-destructive border border-destructive shadow-none">
            {t("communityLoadError")}
          </Card>
        ) : posts.length === 0 ? (
          <Card className="texture-topo p-10 text-center border border-border shadow-none">
            <MessageSquare className="mx-auto size-10 text-primary" aria-hidden="true" />
            <p className="mt-3 text-muted-foreground">{t("communityFeedEmpty")}</p>
          </Card>
        ) : (
          <div className="mx-auto max-w-3xl divide-y divide-border">
            <AnimatePresence mode="popLayout">
              {posts.map((p) => {
                const mine = !!authUser && p.authorId === authUser.id;
                return (
                  <motion.div
                    key={p.id}
                    layout
                    initial={false}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                  >
                    <Card className="py-6 border-0 bg-transparent flex flex-col">
                      <div className="flex items-start gap-3">
                        <div className="size-10 rounded-full border border-border bg-muted text-foreground flex items-center justify-center font-mono text-sm font-bold shrink-0">
                          {initials(p.authorName)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-foreground truncate">{p.authorName}</h3>
                          <div className="mt-1 flex items-center gap-2 flex-wrap">
                            {p.categoryName && (
                              <span className="eyebrow text-primary">{p.categoryName[lang]}</span>
                            )}
                            {p.provinceName && (
                              <span className="eyebrow inline-flex items-center gap-1 text-muted-foreground">
                                <MapPin className="size-3" aria-hidden="true" />{" "}
                                {p.provinceName[lang]}
                              </span>
                            )}
                            <span className="font-mono tabular-nums text-xs text-muted-foreground">
                              {fmtDate(p.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <Link
                        to="/community/$postId"
                        params={{ postId: p.id }}
                        className="mt-3 block"
                      >
                        <h4 className="font-bold text-foreground hover:text-primary transition">
                          {p.title}
                        </h4>
                      </Link>
                      {p.imageUrl && (
                        <img
                          loading="lazy"
                          decoding="async"
                          src={p.imageUrl}
                          alt=""
                          className="mt-3 rounded-md border border-border max-h-52 w-full object-cover"
                        />
                      )}
                      <p className="mt-2 text-sm text-foreground leading-relaxed flex-1 line-clamp-4 whitespace-pre-line">
                        {p.content}
                      </p>

                      <div className="mt-4 pt-3 border-t border-border flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => void handleReaction(p, "like")}
                            aria-label={t("communityLike")}
                            aria-pressed={p.myReaction === "like"}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-mono tabular-nums text-xs font-semibold transition-colors ${
                              p.myReaction === "like"
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border text-foreground hover:border-primary"
                            }`}
                          >
                            <ThumbsUp className="size-4" /> {p.likes}
                          </button>
                          <button
                            onClick={() => void handleReaction(p, "dislike")}
                            aria-label={t("communityDislike")}
                            aria-pressed={p.myReaction === "dislike"}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-mono tabular-nums text-xs font-semibold transition-colors ${
                              p.myReaction === "dislike"
                                ? "border-destructive text-destructive"
                                : "border-border text-foreground hover:border-destructive"
                            }`}
                          >
                            <ThumbsDown className="size-4" /> {p.dislikes}
                          </button>
                        </div>
                        <div className="flex items-center gap-1">
                          {mine && (
                            <>
                              <button
                                onClick={() => openEdit(p)}
                                className="size-8 rounded-md border border-border text-foreground hover:border-primary flex items-center justify-center transition-colors"
                                aria-label={t("communityEditPost")}
                              >
                                <Pencil className="size-4" />
                              </button>
                              <button
                                onClick={() => void handleDelete(p)}
                                className="size-8 rounded-md border border-border text-destructive hover:border-destructive flex items-center justify-center transition-colors"
                                aria-label={t("communityDelete")}
                              >
                                <Trash2 className="size-4" />
                              </button>
                            </>
                          )}
                          {isAdmin && !mine && (
                            <button
                              onClick={() => void handleDelete(p)}
                              className="size-8 rounded-md border border-border text-destructive hover:border-destructive flex items-center justify-center transition-colors"
                              aria-label={t("communityDelete")}
                            >
                              <Trash2 className="size-4" />
                            </button>
                          )}
                          {!mine && (
                            <button
                              onClick={() => openReport(p)}
                              className="size-8 rounded-md border border-border text-muted-foreground hover:border-attention hover:text-attention flex items-center justify-center transition-colors"
                              aria-label={t("communityReport")}
                            >
                              <Flag className="size-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </main>

      <AnimatePresence>
        {editorOpen && (
          <Suspense fallback={null}>
            <PostEditor
              post={editing}
              categories={categories}
              provinces={provinces}
              destinations={destinations}
              experiences={experiences}
              routes={routes}
              onClose={() => setEditorOpen(false)}
              onSaved={() => {
                setEditorOpen(false);
                void loadFeed();
              }}
            />
          </Suspense>
        )}
        {reporting && (
          <Suspense fallback={null}>
            <ReportDialog post={reporting} onClose={() => setReporting(null)} />
          </Suspense>
        )}
      </AnimatePresence>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="font-mono text-3xl font-bold tabular-nums">{value}</p>
      <p className="eyebrow text-muted-foreground">{label}</p>
    </div>
  );
}
