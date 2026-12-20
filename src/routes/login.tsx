import { createFileRoute, useNavigate, Link, redirect } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Eye, EyeOff, Lock, Mail, Store, UserPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/BrandLogo";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { LanguageToggle } from "@/components/LanguageToggle";
import { ThemeToggle } from "@/components/ThemeToggle";
import { toast } from "sonner";
import { ResendConfirmation } from "@/components/ResendConfirmation";

import { HERO_PHOTO, HeroImage } from "@/components/HeroImage";
import { PhotoCredit } from "@/components/PhotoCredit";
import { FORGOT_TXT } from "@/lib/page-texts";
import { getAuthenticatedUser, signInLanding, validateAuthReturnSearch } from "@/lib/auth";

export const Route = createFileRoute("/login")({
  ssr: false,
  validateSearch: validateAuthReturnSearch,
  beforeLoad: async ({ search }) => {
    const user = await getAuthenticatedUser();
    if (user) throw redirect({ to: await signInLanding(user, search.redirect) });
  },
  head: () => ({
    meta: [
      { title: "Entrar — Rovuma GO" },
      { name: "description", content: "Acede à tua conta Rovuma GO e descobre Moçambique." },
      { property: "og:title", content: "Entrar — Rovuma GO" },
      {
        property: "og:description",
        content: "Acede à tua conta Rovuma GO e descobre Moçambique.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { redirect: returnTo } = Route.useSearch();
  const { login, loginAsGuest } = useAuth();
  const { t, lang } = useLang();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (!result.ok) {
      setUnconfirmed(!!result.unconfirmed);
      toast.error(result.error ?? t("invalidCredentials"));
      return;
    }
    setUnconfirmed(false);
    toast.success(t("welcomeBack"));
    const authenticated = await getAuthenticatedUser();
    navigate({ to: authenticated ? await signInLanding(authenticated, returnTo) : "/home" });
  };

  const handleGuest = () => {
    loginAsGuest();
    navigate({ to: "/home" });
  };

  return (
    <div className="min-h-svh grid lg:grid-cols-[1.1fr_1fr]">
      {/* Left visual */}
      <div className="relative hidden lg:block overflow-hidden">
        {/* Hidden below lg: lazy, so phones never download it. */}
        <HeroImage
          alt={HERO_PHOTO.shows[lang]}
          className="absolute inset-0 size-full object-cover"
          sizes="50vw"
        />
        <div className="absolute inset-0 bg-black/60" aria-hidden="true" />
        <PhotoCredit photo={HERO_PHOTO} />
        <div className="relative h-full flex flex-col justify-between p-12 text-white">
          <div className="flex h-9 items-center">
            <BrandLogo onDark tagline className="h-10" />
          </div>
          <p className="mb-4 max-w-md text-3xl leading-tight font-serif italic">
            {HERO_PHOTO.shows[lang]}
          </p>
        </div>
      </div>

      {/* Right form */}
      <div className="relative flex items-center justify-center px-5 pt-20 pb-20 sm:px-10 bg-background">
        <div className="absolute top-4 right-4 flex items-center gap-1">
          <ThemeToggle />
          <LanguageToggle />
        </div>
        {/* Largest element of the page: shown at once (no entrance fade) so it paints with the first render. */}
        <motion.div initial={false} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm">
          <div className="mb-8">
            <div className="flex h-12 items-center mb-6 lg:hidden">
              <BrandLogo tagline className="h-10" />
            </div>
            <h1 className="text-3xl tracking-tight sm:text-4xl">
              {lang === "pt" ? "Entrar na conta" : "Sign in"}
            </h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 h-11"
                  autoComplete="email"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="password">{t("password")}</Label>
                <Link
                  to="/forgot-password"
                  className="text-sm font-medium text-primary hover:underline rounded"
                >
                  {FORGOT_TXT[lang].forgotLink}
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPwd ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10 h-11"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((s) => !s)}
                  className="absolute right-0 top-1/2 grid size-11 place-items-center -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label={
                    lang === "pt"
                      ? showPwd
                        ? "Ocultar palavra-passe"
                        : "Mostrar palavra-passe"
                      : showPwd
                        ? "Hide password"
                        : "Show password"
                  }
                >
                  {showPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" size="lg" disabled={loading} className="w-full h-11">
              {loading ? (lang === "pt" ? "A entrar…" : "Signing in…") : t("login")}
            </Button>
          </form>

          {unconfirmed && (
            <div className="mt-4 space-y-2">
              <p className="text-sm text-muted-foreground">{t("confirmEmailFirst")}</p>
              <ResendConfirmation initialEmail={email} />
            </div>
          )}

          <div className="eyebrow my-5 flex items-center gap-3 text-muted-foreground">
            <div className="h-px bg-border flex-1" />
            {lang === "pt" ? "ou" : "or"}
            <div className="h-px bg-border flex-1" />
          </div>

          <div className="space-y-2">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={handleGuest}
              className="w-full h-11 gap-2"
            >
              <UserPlus className="size-4" />
              {t("continueAsGuest")}
            </Button>
            <Button asChild variant="ghost" size="lg" className="w-full gap-2 text-primary">
              <Link to="/business-register">
                <Store className="size-4" />
                {t("registerBusiness")}
              </Link>
            </Button>
          </div>

          <Link
            to="/signup"
            className="mt-4 flex min-h-11 items-center justify-center gap-2 border-t border-border pt-5 text-sm font-semibold text-primary hover:underline"
          >
            <UserPlus className="size-4" />
            {lang === "pt" ? "Criar uma conta gratuita" : "Create a free account"}
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
