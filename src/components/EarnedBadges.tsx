import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Medal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { badgeIcon } from "@/lib/badge-icons";
import { BADGES, earnedBadges, fetchAchievements } from "@/lib/games";
import { BADGES_TXT } from "@/lib/page-texts";

/**
 * The badges the user really earned (derived from game_completions, game_steps, quiz attempts and
 * points_ledger by lib/games), for the dashboard and the profile. Same query key as /games and
 * /gamification, so the data is shared.
 */
export function EarnedBadges() {
  const { authUser, isGuest } = useAuth();
  const { lang } = useLang();
  const tx = BADGES_TXT[lang];
  const uid = !isGuest ? authUser?.id : undefined;
  const q = useQuery({
    queryKey: ["achievements", uid],
    queryFn: fetchAchievements,
    enabled: !!uid,
  });
  if (!uid) return null;

  const earned = q.data ? earnedBadges(q.data.badgeInput) : [];

  return (
    <section
      aria-labelledby="earned-badges"
      className="rounded-lg border border-border bg-card p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="earned-badges" className="font-semibold flex items-center gap-2">
          <Medal className="size-5 text-primary" aria-hidden />
          {tx.myBadges}
          {q.data && (
            <span className="font-mono text-sm font-normal text-muted-foreground tabular-nums">
              {tx.count(earned.length, BADGES.length)}
            </span>
          )}
        </h2>
        <Button asChild size="sm" variant="outline">
          <Link to="/games">{tx.seeAll}</Link>
        </Button>
      </div>
      {q.isLoading ? (
        <Skeleton className="mt-3 h-12 w-full" />
      ) : q.isError ? (
        <div className="mt-3 flex items-center gap-3 text-sm">
          <span className="flex-1 text-destructive">{tx.loadError}</span>
          <Button size="sm" variant="outline" onClick={() => q.refetch()}>
            {tx.retry}
          </Button>
        </div>
      ) : earned.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{tx.none}</p>
      ) : (
        <ul className="mt-3 flex flex-wrap gap-2">
          {earned.map((b) => {
            const I = badgeIcon(b.id);
            return (
              <li
                key={b.id}
                className="flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-3 text-sm"
              >
                <span
                  className="hex size-7 bg-warning text-warning-foreground flex items-center justify-center"
                  aria-hidden
                >
                  <I className="size-3.5" />
                </span>
                {b.name[lang]}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
