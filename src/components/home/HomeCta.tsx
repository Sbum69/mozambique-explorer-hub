import { Link } from "@tanstack/react-router";
import { ArrowRight, Compass } from "lucide-react";
import { useEffect, useState } from "react";

import type { UserRole } from "@/contexts/AuthContext";
import type { Lang } from "@/contexts/LanguageContext";
import { homeCtaSecondary } from "@/lib/home-cta";
import { HOME_CTA_TXT } from "@/lib/page-texts";

/** Ids the bar watches: the plan card has its own "Ver recomendações", and the bar ends after the rail. */
export const HOME_PLAN_ID = "home-plan";
export const HOME_CTA_END_ID = "home-cta-end";

/** Shortcuts while browsing destinations, away from the planner. */
export function HomeCta({
  lang,
  isGuest,
  role,
  onRecommend,
}: {
  lang: Lang;
  isGuest: boolean;
  /** The signed-in account's role: business-only accounts get the business panel button. */
  role: UserRole | undefined;
  onRecommend: () => void;
}) {
  const t = HOME_CTA_TXT[lang];
  const second = homeCtaSecondary(role, isGuest);
  const business = second.kind === "business";
  const [planOnScreen, setPlanOnScreen] = useState(true);
  const [pastEnd, setPastEnd] = useState(false);
  const hidden = planOnScreen || pastEnd;

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const plan = document.getElementById(HOME_PLAN_ID);
    const end = document.getElementById(HOME_CTA_END_ID);
    const planIo = new IntersectionObserver(([e]) => setPlanOnScreen(e.isIntersecting));
    // Past the end once the marker after the rail reaches the top 40% of the screen (or above it).
    const endIo = new IntersectionObserver(
      ([e]) => setPastEnd(e.isIntersecting || e.boundingClientRect.top < 0),
      { rootMargin: "0px 0px -60% 0px" },
    );
    if (plan) planIo.observe(plan);
    if (end) endIo.observe(end);
    return () => {
      planIo.disconnect();
      endIo.disconnect();
    };
  }, []);

  // Floating helpers (assistant, storage notice) move above the bar while it is shown.
  useEffect(() => {
    const root = document.documentElement;
    if (hidden) delete root.dataset.homeCta;
    else root.dataset.homeCta = "on";
    return () => {
      delete root.dataset.homeCta;
    };
  }, [hidden]);

  return hidden ? null : (
    <nav
      aria-label={t.nav}
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 gap-2 border-t border-border bg-background p-3 pb-[calc(.75rem+env(safe-area-inset-bottom))] text-center text-sm font-semibold md:inset-x-auto md:bottom-5 md:left-1/2 md:w-max md:max-w-[80vw] md:-translate-x-1/2 md:rounded-lg md:border md:p-2"
    >
      <button
        type="button"
        onClick={onRecommend}
        title={t.recommendSub}
        className="flex min-h-12 items-center justify-center gap-2 rounded-md bg-primary px-2 py-1 text-primary-foreground hover:bg-primary-glow md:px-4"
      >
        <Compass className="hidden size-4 sm:block" aria-hidden="true" />
        {t.recommend}
      </button>
      <Link
        to={second.to}
        search={second.search}
        title={business ? t.businessSub : t.appSub}
        className="flex min-h-12 items-center justify-center gap-2 rounded-md px-2 py-1 text-primary hover:bg-muted md:px-4"
      >
        {business ? t.business : t.app}
        <ArrowRight className="hidden size-4 sm:block" aria-hidden="true" />
      </Link>
    </nav>
  );
}
