import { Link } from "@tanstack/react-router";
import { CheckCircle2, Circle, Hourglass, Lock, MapPinned, Route as RouteIcon } from "lucide-react";

import { useProvinces } from "@/hooks/useProvinces";
import {
  ALL_PROVINCES,
  PASSPORT_PREFIX,
  gamesByProvince,
  type GameState,
  type ProvinceGames,
} from "@/lib/games";
import { BADGES_TXT } from "@/lib/page-texts";

type Status = ProvinceGames["games"][number]["status"];

// The status always has an icon and a word, never only a colour.
const STATUS_ICON: Record<Status, { icon: typeof Lock; cls: string }> = {
  completed: { icon: CheckCircle2, cls: "text-success" },
  in_progress: { icon: Hourglass, cls: "text-primary" },
  available: { icon: Circle, cls: "text-muted-foreground" },
  locked: { icon: Lock, cls: "text-muted-foreground" },
};

/**
 * Games of each province, from game_catalog.province_id (only real links: today the passports).
 * Games without a province are shown in the main grid ("anywhere in the country").
 */
export function GamesByProvince({
  state,
  lang,
  titleOf,
}: {
  state: GameState;
  lang: "pt" | "en";
  titleOf: (key: string) => string | null;
}) {
  const tx = BADGES_TXT[lang];
  const { provinces, loading, error } = useProvinces();
  // Display order: south → centre → north (PROVINCE_REGIONS), then any other active province.
  const ordered = [
    ...ALL_PROVINCES.flatMap((code) => provinces.filter((p) => p.code === code)),
    ...provinces.filter((p) => !(ALL_PROVINCES as readonly string[]).includes(p.code)),
  ];
  const groups = gamesByProvince(state, ordered).filter(
    (g): g is ProvinceGames & { province: string } => g.province !== null,
  );

  const name = (code: string) => provinces.find((p) => p.code === code)?.name[lang] ?? code;
  const gameTitle = (key: string, province: string) =>
    key.startsWith(PASSPORT_PREFIX) ? tx.passport(name(province)) : (titleOf(key) ?? key);

  return (
    <section className="mt-6" aria-labelledby="games-by-province">
      <h2 id="games-by-province" className="font-bold text-lg flex items-center gap-2">
        <MapPinned className="size-5 text-primary" aria-hidden />
        {tx.byProvince}
      </h2>
      {loading ? (
        <p className="mt-2 text-sm text-muted-foreground">{tx.loading}</p>
      ) : error ? (
        <p className="mt-2 text-sm text-destructive">{tx.provincesError}</p>
      ) : groups.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">{tx.noProvinceGames}</p>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {groups.map(({ province, games }) => {
            const done = games.filter((g) => g.status === "completed").length;
            return (
              <li key={province} className="rounded-lg border border-border bg-card p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-semibold">{name(province)}</p>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {tx.count(done, games.length)}
                  </span>
                </div>
                <ul className="mt-2 space-y-1.5">
                  {games.map(({ game, status }) => {
                    const s = STATUS_ICON[status];
                    return (
                      <li key={game.key} className="flex items-center gap-2 text-sm">
                        <s.icon className={`size-4 shrink-0 ${s.cls}`} aria-hidden />
                        <span className="flex-1">{gameTitle(game.key, province)}</span>
                        <span className="text-xs text-muted-foreground">{tx.status[status]}</span>
                      </li>
                    );
                  })}
                </ul>
                <Link
                  to="/itineraries"
                  search={{ province }}
                  className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-2 hover:underline"
                >
                  <RouteIcon className="size-4" aria-hidden />
                  {tx.officialRoutes}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
