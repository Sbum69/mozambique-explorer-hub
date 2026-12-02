import { Link } from "@tanstack/react-router";
import { Loader2, Stamp } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { routeGivesPassport, type ItineraryRoute, type RouteProgress } from "@/lib/routes";

/**
 * Route → game: an official itinerary gives its province's passport (or the Grande Viagem when it
 * crosses 2+ provinces) once every stop has an approved photo.
 */
export function RoutePassportCard({
  route,
  progress,
  lang,
  onClaimed,
}: {
  route: ItineraryRoute;
  progress: RouteProgress | null;
  lang: "pt" | "en";
  onClaimed: () => void | Promise<void>;
}) {
  const pt = lang === "pt";
  const [busy, setBusy] = useState(false);
  if (!routeGivesPassport(route)) return null;
  const grand = route.provinces.length >= 2;
  const name = grand
    ? pt
      ? "Grande Viagem"
      : "Grand Tour"
    : route.province
      ? pt
        ? `Passaporte de ${route.province.name.pt}`
        : `${route.province.name.en} passport`
      : null;
  if (!name) return null;

  const claim = async () => {
    if (!progress) return;
    setBusy(true);
    // lib/games only loads when claiming (keeps it out of the itinerary page's first load).
    const { claimPassport } = await import("@/lib/games");
    const r = await claimPassport(progress.id, pt);
    setBusy(false);
    if (!r.ok) {
      toast.error(r.message);
      return;
    }
    toast.success(
      r.awarded
        ? pt
          ? `${name}: ganho!`
          : `${name}: won!`
        : pt
          ? "Já tinhas este jogo."
          : "You already have this game.",
    );
    await onClaimed();
  };

  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <p className="eyebrow text-muted-foreground">{pt ? "Passaporte" : "Passport"}</p>
      <h3 className="mt-2 font-expanded uppercase flex items-center gap-3 leading-tight">
        <span
          className="hex flex size-10 shrink-0 items-center justify-center bg-warning text-warning-foreground"
          aria-hidden
        >
          <Stamp className="size-5" />
        </span>
        {name}
      </h3>
      <p className="text-sm text-muted-foreground mt-1">
        {pt
          ? "Conclui todas as paragens com uma fotografia aprovada para ganhar este jogo."
          : "Complete every stop with an approved photo to win this game."}
      </p>
      {progress?.status === "completed" && (
        <Button
          className="w-full mt-3 gap-2 bg-warning text-warning-foreground hover:bg-warning/90"
          disabled={busy}
          onClick={() => void claim()}
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Stamp className="size-4" />}
          {pt ? "Receber" : "Claim"}
        </Button>
      )}
      <Link
        to="/games"
        className="mt-3 inline-block text-sm font-medium text-primary underline-offset-2 hover:underline"
      >
        {pt ? "Ver passaportes" : "See passports"}
      </Link>
    </section>
  );
}
