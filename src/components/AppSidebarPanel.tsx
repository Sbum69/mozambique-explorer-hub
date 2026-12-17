import { Link, useNavigate, useRouterState } from "@tanstack/react-router";

import { BrandLogo } from "@/components/BrandLogo";
import { LegalFooterLinks } from "@/components/LegalFooterLinks";
import { SupportSection } from "@/components/SupportSection";
import {
  X,
  Home,
  LayoutDashboard,
  Bookmark,
  Bell,
  Map,
  Compass,
  Trophy,
  Activity,
  BookOpen,
  Heart,
  Users,
  Info,
  ArrowRight,
  Crown,
  LogOut,
  LogIn,
  Shield,
  Gamepad2,
  CalendarCheck,
  SlidersHorizontal,
  Store,
  Settings,
  UserPlus,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useAuthGate } from "@/contexts/AuthGateContext";
import { useLang } from "@/contexts/LanguageContext";
import { useIsNativeApp } from "@/lib/native";
import { SETTINGS_TXT } from "@/lib/page-texts";

interface NavItem {
  to: string;
  icon: LucideIcon;
  label: { pt: string; en: string };
  /** Requires an account: hidden for guests so they are never bounced to /login. */
  privateOnly?: boolean;
}

/** Paid plans are not offered yet: the card stays in the code, hidden until there is a real plan. */
const SHOW_PLANS = false;

const SECTIONS: { title: { pt: string; en: string }; items: NavItem[] }[] = [
  {
    title: { pt: "Geral", en: "General" },
    items: [
      { to: "/home", icon: Home, label: { pt: "Home", en: "Home" } },
      {
        to: "/dashboard",
        icon: LayoutDashboard,
        label: { pt: "Painel", en: "Dashboard" },
        privateOnly: true,
      },
      {
        to: "/bookings",
        icon: CalendarCheck,
        label: { pt: "Minhas Reservas", en: "My Bookings" },
        privateOnly: true,
      },
      {
        to: "/favorites",
        icon: Bookmark,
        label: { pt: "Favoritos", en: "Favorites" },
        privateOnly: true,
      },
      {
        to: "/preferences",
        icon: SlidersHorizontal,
        label: { pt: "Editar Preferências", en: "Edit Preferences" },
        privateOnly: true,
      },
      {
        to: "/settings",
        icon: Settings,
        label: { pt: "Definições", en: "Settings" },
        privateOnly: true,
      },
      {
        to: "/news-alerts",
        icon: Bell,
        label: { pt: "Notícias & Avisos", en: "News & Alerts" },
      },
    ],
  },
  {
    title: { pt: "Explorar", en: "Explore" },
    items: [
      { to: "/map", icon: Map, label: { pt: "Mapa", en: "Map" } },
      { to: "/experiences", icon: Compass, label: { pt: "Atividades", en: "Activities" } },
      {
        to: "/community-experiences",
        icon: Users,
        label: { pt: "Experiências Comunitárias", en: "Community Experiences" },
      },
      { to: "/businesses", icon: Store, label: { pt: "Negócios Locais", en: "Local Businesses" } },
      { to: "/itineraries", icon: Heart, label: { pt: "Roteiros", en: "Itineraries" } },
      {
        to: "/gamification",
        icon: Trophy,
        label: { pt: "Conquistas", en: "Achievements" },
        privateOnly: true,
      },
      {
        to: "/games",
        icon: Gamepad2,
        label: { pt: "Jogar Desafios", en: "Play Challenges" },
        privateOnly: true,
      },
      { to: "/impact", icon: Activity, label: { pt: "Impacto Social", en: "Social Impact" } },
    ],
  },
  {
    title: { pt: "Cultura & Comunidade", en: "Culture & Community" },
    items: [
      {
        to: "/culture-history",
        icon: BookOpen,
        label: { pt: "Cultura & História", en: "Culture & History" },
      },
      {
        to: "/useful-info",
        icon: Info,
        label: { pt: "Centro de Conhecimento", en: "Knowledge Center" },
      },
      { to: "/community", icon: Users, label: { pt: "Comunidade", en: "Community" } },
    ],
  },
];

/** Sidebar body, loaded on demand: Radix only mounts it while the sheet is open. */
export function AppSidebarPanel({ close }: { close: () => void }) {
  const { user, logout, isAuthenticated } = useAuth();
  const { lang } = useLang();
  const nativeApp = useIsNativeApp();
  const navigate = useNavigate();
  const { requireAccount } = useAuthGate();
  const currentPath = useRouterState({ select: (s) => s.location.pathname });

  const isAdmin = user?.role === "admin";
  const sections = SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => isAuthenticated || !item.privateOnly),
  })).filter((section) => section.items.length > 0);

  return (
    <>
      {/* Header */}
      <div className="relative bg-background text-foreground border-b border-border">
        <div className="flex h-16 items-center justify-between gap-3 px-5">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-md border border-border bg-card text-primary flex items-center justify-center">
              {isAdmin ? <Shield className="size-4" /> : <Map className="size-4" />}
            </div>
            <div>
              <BrandLogo className="h-7" />
              <p className="eyebrow mt-1 text-muted-foreground">
                {lang === "pt" ? "Moçambique" : "Mozambique"}
              </p>
            </div>
          </div>
          <button
            onClick={close}
            className="size-8 rounded-sm hover:bg-accent flex items-center justify-center"
            aria-label={lang === "pt" ? "Fechar menu" : "Close menu"}
          >
            <X className="size-4" />
          </button>
        </div>

        {user && isAuthenticated && (
          <div className="flex items-center gap-3 border-t border-border px-5 py-4">
            <div className="size-10 rounded-full border border-border bg-card text-primary flex items-center justify-center font-mono font-bold">
              {user.displayName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="font-semibold truncate">{user.displayName}</p>
              <p className="eyebrow text-muted-foreground">
                {isAdmin
                  ? SETTINGS_TXT[lang].roleAdmin
                  : user.role === "business-small" || user.role === "business-large"
                    ? SETTINGS_TXT[lang].roleBusiness
                    : SETTINGS_TXT[lang].roleTourist}
              </p>
            </div>
          </div>
        )}
      </div>

      {!isAuthenticated && (
        <div className="mx-4 mt-4 grid grid-cols-2 gap-2">
          <Button
            className="gap-1.5"
            onClick={() => {
              close();
              navigate({ to: "/login" });
            }}
          >
            <LogIn className="size-4" />
            {lang === "pt" ? "Entrar" : "Sign in"}
          </Button>
          <Button
            variant="outline"
            className="gap-1.5"
            onClick={() => {
              close();
              navigate({ to: "/signup" });
            }}
          >
            <UserPlus className="size-4" />
            {lang === "pt" ? "Criar conta" : "Create account"}
          </Button>
        </div>
      )}

      {/* Discover Adventures CTA */}
      <div className="mx-4 mt-4">
        <button
          type="button"
          onClick={() => {
            close();
            // Guests get the "create an account" prompt; with an account it opens the experiences.
            if (requireAccount(lang === "pt" ? "descobrir aventuras" : "discover adventures"))
              navigate({ to: "/experiences" });
          }}
          className="texture-topo w-full rounded-lg border border-border bg-card p-4 text-left text-foreground hover:border-primary transition-colors"
        >
          <span className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-3">
              <Compass className="size-5 shrink-0 text-primary" aria-hidden="true" />
              <span>
                <span className="block font-bold text-sm">
                  {lang === "pt" ? "Descobrir Aventuras" : "Discover Adventures"}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {lang === "pt" ? "Explora experiências únicas" : "Explore unique experiences"}
                </span>
              </span>
            </span>
            <ArrowRight className="size-5 shrink-0 text-primary" aria-hidden="true" />
          </span>
        </button>
      </div>

      {/* Nav sections */}
      <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-4 divide-y divide-border [&>*+*]:pt-4">
        {sections.map((section, sIdx) => (
          <div key={sIdx}>
            <p className="eyebrow text-muted-foreground px-3 mb-2">{section.title[lang]}</p>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const active = currentPath === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to as never}
                    onClick={close}
                    aria-current={active ? "page" : undefined}
                    className={`group flex items-center gap-3 px-3 py-2 rounded-sm text-sm transition-colors ${
                      active
                        ? "text-foreground font-semibold bg-accent/60"
                        : "text-muted-foreground font-medium hover:bg-accent hover:text-accent-foreground"
                    }`}
                  >
                    <item.icon
                      className={`size-4 shrink-0 ${active ? "text-primary" : ""}`}
                      aria-hidden="true"
                    />
                    <span className="flex-1">{item.label[lang]}</span>
                    {active && <span className="size-1.5 shrink-0 bg-primary" aria-hidden="true" />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        {/* Support: for everyone (guests too), on desktop and phone (same menu). */}
        <SupportSection lang={lang} onNavigate={close} />

        {/* Premium card */}
        {SHOW_PLANS && !nativeApp && user && user.role !== "guest" && (
          <div className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-center gap-2 mb-2">
              <Crown className="size-5" />
              <p className="font-bold text-sm">{lang === "pt" ? "Plano Básico" : "Free Plan"}</p>
            </div>
            <p className="text-xs text-muted-foreground mb-3">
              {lang === "pt"
                ? "Roteiros personalizados e sem anúncios. Modo offline: implementações futuras."
                : "Custom itineraries and no ads. Offline mode: future implementations."}
            </p>
            <Button size="sm" variant="secondary" className="w-full">
              {lang === "pt" ? "Ver Planos" : "View Plans"}
            </Button>
          </div>
        )}
      </nav>

      {/* Footer actions (guests sign in at the top) */}
      {isAuthenticated && (
        <div className="border-t border-border p-4 space-y-2">
          {isAdmin && (
            <Button
              variant="default"
              className="w-full"
              onClick={() => {
                navigate({ to: "/admin" });
                close();
              }}
            >
              <Shield className="size-4" />
              {lang === "pt" ? "Painel Admin" : "Admin Panel"}
            </Button>
          )}
          {isAuthenticated && (
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                close();
                void logout().then(() => navigate({ to: "/login", replace: true }));
              }}
            >
              <LogOut className="size-4" />
              {lang === "pt" ? "Sair" : "Sign out"}
            </Button>
          )}
        </div>
      )}
      <LegalFooterLinks className="border-t border-border px-4 py-3" onNavigate={close} />
    </>
  );
}
