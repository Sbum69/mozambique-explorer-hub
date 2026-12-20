import { Link } from "@tanstack/react-router";
import { useLang } from "@/contexts/LanguageContext";

/** Frequent public journeys. The drawer retains the complete role-aware navigation. */
export function ExploreLinks() {
  const { lang } = useLang();
  const pt = lang === "pt";
  return (
    <div className="hidden items-center gap-6 text-sm font-medium lg:flex xl:gap-8 [&>a]:py-3 [&>a]:underline-offset-8 [&>a:hover]:underline [&>a[aria-current]]:font-bold [&>a[aria-current]]:text-primary [&>a[aria-current]]:underline">
      <Link to="/map">{pt ? "Mapa" : "Map"}</Link>
      <Link to="/itineraries">{pt ? "Roteiros" : "Itineraries"}</Link>
      <Link to="/experiences">{pt ? "Atividades" : "Activities"}</Link>
      <Link to="/community">{pt ? "Comunidade" : "Community"}</Link>
    </div>
  );
}
