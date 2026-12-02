import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  Compass,
  Footprints,
  Globe,
  History,
  Lock,
  Sprout,
  Star,
  Trophy,
} from "lucide-react";

const LEVEL_ICONS = [Sprout, Compass, Footprints, Globe, Trophy];
const iconFor = (level: number) =>
  LEVEL_ICONS[Math.min(LEVEL_ICONS.length, Math.max(1, level)) - 1];
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import {
  fetchMyPoints,
  levelFor,
  LEVELS,
  POINT_VALUES,
  REASON_LABELS,
  SOURCE_LABELS,
  sourceOf,
} from "@/lib/points";

export function PointsCard({
  historyLimit = 5,
  showLevels = false,
}: {
  historyLimit?: number;
  showLevels?: boolean;
}) {
  const { authUser, isGuest } = useAuth();
  const { lang } = useLang();
  const uid = authUser?.id;
  const q = useQuery({
    queryKey: ["my-points", uid, historyLimit],
    queryFn: () => fetchMyPoints(historyLimit),
    enabled: !!uid && !isGuest,
  });
  const pt = lang === "pt";
  if (isGuest) return null;

  // Same shape as the loaded card (level row, progress, history), shown while the session and the
  // points load, so the page below does not jump when they arrive.
  if (!uid || q.isLoading) {
    return (
      // On phones the loaded card wraps to about 384px (level row on two lines, long empty-state text).
      <Card
        className="p-6 rounded-lg border-border shadow-none min-h-96 sm:min-h-0"
        aria-busy="true"
      >
        <div className="flex items-center gap-4">
          <Skeleton className="size-16 rounded-md" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-6 w-40" />
          </div>
          <Skeleton className="h-10 w-20" />
        </div>
        <Skeleton className="mt-5 h-2 w-full" />
        <Skeleton className="mt-2 h-3 w-2/3" />
        <Skeleton className="mt-6 h-4 w-40" />
        <Skeleton className="mt-3 h-10 w-full" />
      </Card>
    );
  }
  if (q.isError || !q.data) {
    return (
      <Card className="p-6 rounded-lg border-border shadow-none flex flex-wrap items-center gap-3">
        <AlertCircle className="size-5 text-destructive" />
        <p className="text-sm flex-1">
          {pt ? "Não foi possível carregar os teus pontos." : "We couldn't load your points."}
        </p>
        <Button size="sm" variant="outline" onClick={() => q.refetch()}>
          {pt ? "Tentar novamente" : "Try again"}
        </Button>
      </Card>
    );
  }

  const { total, balance, recent } = q.data;
  const lv = levelFor(total);
  const filled = Math.floor(lv.progress / 10);
  const fmtDate = (s: string) =>
    new Date(s).toLocaleDateString(pt ? "pt-PT" : "en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  const LevelIcon = iconFor(lv.current.level);

  return (
    <section className="rounded-lg border border-border bg-card text-card-foreground overflow-hidden">
      <div className="texture-topo bg-background p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-5 rounded-lg border border-border bg-card p-5">
          <div
            className="hex bg-warning text-warning-foreground size-24 shrink-0 flex flex-col items-center justify-center"
            aria-hidden="true"
          >
            <LevelIcon className="size-7" />
            <span className="font-mono text-2xl font-bold tabular-nums leading-none mt-1">
              {lv.current.level}
            </span>
          </div>
          <div className="flex-1 min-w-[12rem]">
            <p className="eyebrow text-muted-foreground">
              {pt ? "Nível" : "Level"} {lv.current.level} / {LEVELS.length}
            </p>
            <p className="font-expanded uppercase text-2xl sm:text-3xl leading-tight">
              {lv.current.name[lang]}
            </p>
          </div>
          <dl className="flex gap-6 text-right">
            <div>
              <dt className="eyebrow text-muted-foreground">XP</dt>
              <dd className="font-mono text-3xl sm:text-4xl font-bold tabular-nums flex items-center gap-1 justify-end">
                <Star className="size-5 text-primary fill-current" aria-hidden="true" />
                {total.toLocaleString()}
              </dd>
            </div>
            <div>
              <dt className="eyebrow text-muted-foreground">
                {pt ? "pontos resgatáveis" : "redeemable points"}
              </dt>
              <dd className="font-mono text-3xl sm:text-4xl font-bold tabular-nums">
                {balance.toLocaleString()}
              </dd>
            </div>
          </dl>
          <div className="basis-full">
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(lv.progress)}
              aria-label={pt ? "Progresso de nível" : "Level progress"}
              className="grid grid-cols-10 gap-1"
            >
              {Array.from({ length: 10 }, (_, i) => (
                <span
                  key={i}
                  className={`h-2.5 rounded-sm ${i < filled ? "bg-warning" : "bg-muted"}`}
                />
              ))}
            </div>
            <p className="eyebrow text-muted-foreground mt-2 tabular-nums">
              {lv.next
                ? pt
                  ? `Faltam ${lv.toNext} XP para ${lv.next.name.pt}`
                  : `${lv.toNext} XP to ${lv.next.name.en}`
                : pt
                  ? "Atingiste o nível máximo."
                  : "You reached the top level."}
            </p>
          </div>
        </div>
      </div>

      {showLevels && (
        <div className="border-t border-border p-4 sm:p-6">
          <p className="eyebrow text-muted-foreground">{pt ? "Percurso" : "Path"}</p>
          <h3 className="text-sm font-semibold mb-4">
            {pt ? "Níveis e emblemas" : "Levels and badges"}
          </h3>
          <ol className="relative grid grid-cols-2 sm:grid-cols-5 gap-4">
            <span
              aria-hidden="true"
              className="hidden sm:block absolute left-[10%] right-[10%] top-8 border-t-2 border-dashed border-border"
            />
            {LEVELS.map((l) => {
              const reached = total >= l.minPoints;
              const isCurrent = l.level === lv.current.level;
              const I = iconFor(l.level);
              return (
                <li key={l.level} className="relative text-center">
                  <div
                    className={`mx-auto size-16 rounded-full ${isCurrent ? "ring-2 ring-primary ring-offset-2 ring-offset-card" : ""}`}
                  >
                    <div
                      className={`hex size-16 flex items-center justify-center ${reached ? "bg-warning text-warning-foreground" : "bg-muted text-muted-foreground"}`}
                      aria-hidden="true"
                    >
                      {reached ? <I className="size-6" /> : <Lock className="size-6" />}
                    </div>
                  </div>
                  <p className="text-xs font-semibold mt-2">{l.name[lang]}</p>
                  <p className="eyebrow text-[11px] text-muted-foreground tabular-nums">
                    {l.minPoints} {pt ? "pts" : "pts"} ·{" "}
                    {reached ? (pt ? "alcançado" : "reached") : pt ? "bloqueado" : "locked"}
                  </p>
                  {isCurrent && (
                    <p className="eyebrow text-[11px] text-primary mt-1">
                      {pt ? "Estás aqui" : "You are here"}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      )}

      <div className="border-t border-border p-4 sm:p-6">
        <h3 className="text-sm font-semibold flex items-center gap-2 mb-2">
          <History className="size-4" aria-hidden="true" />
          {pt ? "Últimas transações" : "Recent transactions"}
        </h3>
        {recent.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {pt
              ? `Ainda sem pontos. Ganhas ${POINT_VALUES.booking_completed} por atividade concluída, ${POINT_VALUES.route_stop_proof} por paragem de roteiro com foto, ${POINT_VALUES.route_completed} por roteiro concluído com todas as provas e XP por cada jogo verificado concluído.`
              : `No points yet. You earn ${POINT_VALUES.booking_completed} per completed activity, ${POINT_VALUES.route_stop_proof} per route stop with a photo, ${POINT_VALUES.route_completed} per route completed with every proof and XP for each verified game completed.`}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th scope="col" className="eyebrow font-normal text-muted-foreground py-2 pr-3">
                    {pt ? "Data" : "Date"}
                  </th>
                  <th scope="col" className="eyebrow font-normal text-muted-foreground py-2 pr-3">
                    {pt ? "Origem" : "Source"}
                  </th>
                  <th
                    scope="col"
                    className="eyebrow font-normal text-muted-foreground py-2 text-right"
                  >
                    XP
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {recent.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2 pr-3 font-mono text-xs tabular-nums text-muted-foreground whitespace-nowrap align-top">
                      {fmtDate(tx.createdAt)}
                    </td>
                    <td className="py-2 pr-3">
                      <span className="eyebrow mr-2 inline-block rounded-sm border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        {SOURCE_LABELS[sourceOf(tx.reason)][lang]}
                      </span>
                      {REASON_LABELS[tx.reason]?.[lang] ?? tx.reason}
                      {tx.kind === "reversal" && (
                        <span className="text-muted-foreground">
                          {" "}
                          · {pt ? "revertido" : "reversed"}
                        </span>
                      )}
                    </td>
                    <td
                      className={`py-2 text-right font-mono font-semibold tabular-nums whitespace-nowrap align-top ${tx.points > 0 ? "text-primary" : "text-destructive"}`}
                    >
                      {tx.points > 0 ? "+" : ""}
                      {tx.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
