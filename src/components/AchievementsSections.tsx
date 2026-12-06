import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Gift, Lock, Medal, Gamepad2, AlertCircle, MapPin } from "lucide-react";
import { badgeIcon } from "@/lib/badge-icons";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { fetchMyPoints } from "@/lib/points";
import { useProvinces } from "@/hooks/useProvinces";
import { usePersonalPrefs } from "@/hooks/usePersonalPrefs";
import {
  REWARDS_PROVINCE_TXT,
  REWARD_CODES_TXT,
  REWARD_MEDIA_TXT,
  REWARD_TERMS_TXT,
} from "@/lib/page-texts";
import { CopyCodeRow, RewardImage } from "@/components/RewardImage";
import { asRewardKind } from "@/lib/rewards";
import { formatDay, isPastDay } from "@/lib/maputo-date";
import {
  ALL_PROVINCES_FILTER,
  defaultRewardProvince,
  filterRewardsByProvince,
  pickupAddress,
  rewardProvinceId,
} from "@/lib/reward-province";
import {
  BADGES,
  badgeStatus,
  progressText,
  fetchAchievements,
  fetchLeaderboard,
  fetchRewards,
  redeemReward,
  gameErrorText,
  type Redemption,
} from "@/lib/games";

function useUid() {
  const { authUser, isGuest } = useAuth();
  return !isGuest ? authUser?.id : undefined;
}

function ErrorRow({ onRetry }: { onRetry: () => void }) {
  const { lang } = useLang();
  return (
    <div className="flex items-center gap-3 text-sm">
      <AlertCircle className="size-5 text-destructive" />
      <span className="flex-1">
        {lang === "pt" ? "Não foi possível carregar." : "Couldn't load."}
      </span>
      <Button size="sm" variant="outline" onClick={onRetry}>
        {lang === "pt" ? "Tentar novamente" : "Try again"}
      </Button>
    </div>
  );
}

export function ChallengesAndBadges() {
  const uid = useUid();
  const { lang } = useLang();
  const pt = lang === "pt";
  const q = useQuery({
    queryKey: ["achievements", uid],
    queryFn: fetchAchievements,
    enabled: !!uid,
  });
  if (!uid) return null;
  return (
    <Card className="p-6 rounded-lg border-border shadow-none">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="font-semibold flex items-center gap-2">
          <Medal className="size-5 text-primary" />
          {pt ? "Desafios e selos" : "Challenges and badges"}
        </h2>
        <Button
          asChild
          size="sm"
          className="gap-1 bg-warning text-warning-foreground hover:bg-warning/90"
        >
          <Link to="/games">
            <Gamepad2 className="size-4" aria-hidden="true" />
            {pt ? "Jogar" : "Play"}
          </Link>
        </Button>
      </div>
      {q.isLoading ? (
        <Skeleton className="h-24 w-full" />
      ) : q.isError || !q.data ? (
        <ErrorRow onRetry={() => q.refetch()} />
      ) : (
        (() => {
          const { state, badgeInput } = q.data;
          const verifiable = state.catalog.filter((c) => c.xp > 0);
          const doneV = verifiable.filter((c) => state.completed[c.key]).length;
          const started = Object.keys(state.progress).filter((k) => !state.completed[k]).length;
          return (
            <>
              <p className="text-sm text-muted-foreground">
                {pt
                  ? `Jogos verificados concluídos: ${doneV}/${verifiable.length} · em progresso: ${started}`
                  : `Verified games completed: ${doneV}/${verifiable.length} · in progress: ${started}`}
              </p>
              {(() => {
                const pct = verifiable.length ? (doneV / verifiable.length) * 100 : 0;
                const filled = Math.floor(pct / 10);
                return (
                  <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(pct)}
                    aria-label={pt ? "Jogos verificados concluídos" : "Verified games completed"}
                    className="mt-2 grid grid-cols-10 gap-1"
                  >
                    {Array.from({ length: 10 }, (_, i) => (
                      <span
                        key={i}
                        className={`h-2 rounded-sm ${i < filled ? "bg-warning" : "bg-muted"}`}
                      />
                    ))}
                  </div>
                );
              })()}
              <ul className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {BADGES.map((b) => {
                  const st = badgeStatus(b, badgeInput);
                  return (
                    <li
                      key={b.id}
                      className={`rounded-lg border p-3 text-center ${st.earned ? "border-border" : "border-dashed border-border"}`}
                    >
                      <div
                        className={`hex mx-auto size-14 flex items-center justify-center ${st.earned ? "bg-warning text-warning-foreground" : "bg-muted text-muted-foreground"}`}
                        aria-hidden="true"
                      >
                        {st.earned ? (
                          (() => {
                            const I = badgeIcon(b.id);
                            return <I className="size-6" />;
                          })()
                        ) : (
                          <Lock className="size-6" />
                        )}
                      </div>
                      <p className="text-xs font-semibold mt-2">{b.name[lang]}</p>
                      <p className="text-[11px] text-muted-foreground">{b.requirement[lang]}</p>
                      <Badge variant="outline" className="mt-1 font-mono text-[10px] tabular-nums">
                        {progressText(st.have, st.need, lang)}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            </>
          );
        })()
      )}
    </Card>
  );
}

export function Leaderboard() {
  const uid = useUid();
  const { lang } = useLang();
  const pt = lang === "pt";
  const q = useQuery({
    queryKey: ["leaderboard", uid],
    queryFn: () => fetchLeaderboard(20),
    enabled: !!uid,
  });
  if (!uid) return null;
  return (
    <Card className="p-6 rounded-lg border-border shadow-none">
      <h2 className="font-semibold mb-1">{pt ? "Placar" : "Leaderboard"}</h2>
      <p className="text-xs text-muted-foreground mb-3">
        {pt
          ? "Classificação por XP acumulado (resgates não reduzem o XP). Só é mostrado o primeiro nome."
          : "Ranked by accumulated XP (redemptions don't reduce XP). Only first names are shown."}
      </p>
      {q.isLoading ? (
        <Skeleton className="h-24 w-full" />
      ) : q.isError ? (
        <ErrorRow onRetry={() => q.refetch()} />
      ) : (q.data ?? []).length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {pt ? "Ainda ninguém ganhou XP." : "Nobody has earned XP yet."}
        </p>
      ) : (
        <ol className="divide-y divide-border">
          {q.data!.map((r) => (
            <li
              key={`${r.rank}-${r.isMe}-${r.name}`}
              className={`py-2 flex items-center gap-3 text-sm ${r.isMe ? "font-semibold text-primary" : ""}`}
            >
              <span className="w-8 text-right font-mono tabular-nums">#{r.rank}</span>
              <span className="flex-1 truncate">
                {r.name ?? (pt ? "Viajante" : "Traveller")}
                {r.isMe ? (pt ? " (tu)" : " (you)") : ""}
              </span>
              <span className="font-mono tabular-nums">{r.xp.toLocaleString()} XP</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

export function RewardsSection() {
  const uid = useUid();
  const { lang } = useLang();
  const pt = lang === "pt";
  const qc = useQueryClient();
  const rq = useQuery({ queryKey: ["rewards", uid], queryFn: fetchRewards, enabled: !!uid });
  const pq = useQuery({
    queryKey: ["my-points", uid, 20],
    queryFn: () => fetchMyPoints(20),
    enabled: !!uid,
  });
  const [busy, setBusy] = useState<string | null>(null);
  const [last, setLast] = useState<Redemption | null>(null);
  const ct = REWARD_CODES_TXT[lang];
  const media = REWARD_MEDIA_TXT[lang];
  // Province filter: the user's preferred province by default (businesses.province_id).
  const { provinces } = useProvinces();
  const prefs = usePersonalPrefs();
  const [chosenProvince, setChosenProvince] = useState<string | null>(null);
  const defaultProvince = defaultRewardProvince(prefs.provinces, provinces);
  const provinceFilter = chosenProvince ?? defaultProvince;
  const rp = REWARDS_PROVINCE_TXT[lang];
  if (!uid) return null;
  const balance = pq.data?.balance ?? 0;
  const provinceName = (id: string | null) =>
    id ? (provinces.find((p) => p.id === id)?.name[lang] ?? null) : null;
  const shown = rq.data ? filterRewardsByProvince(rq.data.rewards, provinceFilter) : [];

  const redeem = async (id: string) => {
    if (busy) return;
    setBusy(id);
    try {
      const r = await redeemReward(id, crypto.randomUUID());
      // Shown below with copy buttons (EK-… voucher and, with a pool, the business code).
      setLast(r);
      toast.success(r.duplicate ? ct.redeemedDuplicate : ct.redeemedTitle);
      qc.invalidateQueries({ queryKey: ["rewards", uid] });
      qc.invalidateQueries({ queryKey: ["my-points", uid] });
    } catch (e) {
      toast.error(gameErrorText((e as Error).message, pt));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card className="p-6 rounded-lg border-border shadow-none">
      <h2 className="font-semibold flex items-center gap-2 mb-1">
        <Gift className="size-5 text-primary" />
        {pt ? "Recompensas" : "Rewards"}
      </h2>
      <p className="text-sm mb-3">
        {pt ? "Saldo resgatável" : "Redeemable balance"}:{" "}
        <strong className="font-mono tabular-nums">
          {pq.isLoading ? "…" : balance.toLocaleString()}
        </strong>{" "}
        {pt ? "pontos" : "points"}
      </p>
      {rq.isLoading ? (
        <Skeleton className="h-20 w-full" />
      ) : rq.isError || !rq.data ? (
        <ErrorRow onRetry={() => rq.refetch()} />
      ) : (
        <>
          {rq.data.rewards.length > 0 && (
            <div className="mb-3">
              <label htmlFor="reward-province" className="text-sm font-medium">
                {rp.province}
              </label>
              <select
                id="reward-province"
                value={provinceFilter}
                onChange={(e) => setChosenProvince(e.target.value)}
                className="mt-1 block w-full sm:w-72 rounded-md border border-input bg-card px-3 py-2 text-sm"
              >
                <option value={ALL_PROVINCES_FILTER}>{rp.all}</option>
                {provinces.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name[lang]}
                  </option>
                ))}
              </select>
              {chosenProvince === null && defaultProvince !== ALL_PROVINCES_FILTER && (
                <p className="mt-1 text-xs text-muted-foreground">{rp.fromPrefs}</p>
              )}
            </div>
          )}
          {rq.data.rewards.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {pt
                ? "Ainda não há recompensas disponíveis. Os teus pontos ficam guardados até haver recompensas reais."
                : "No rewards available yet. Your points stay saved until real rewards are added."}
            </p>
          ) : shown.length === 0 ? (
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <span>{rp.emptyProvince}</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setChosenProvince(ALL_PROVINCES_FILTER)}
              >
                {rp.seeAll}
              </Button>
            </div>
          ) : (
            <ul className="grid lg:grid-cols-2 gap-3">
              {shown.map((r) => {
                const title = (lang === "en" && r.title_en) || r.title_pt;
                const desc = (lang === "en" && r.description_en) || r.description_pt;
                const soldOut = r.stock !== null && r.stock <= 0;
                const kind = asRewardKind(r.kind);
                return (
                  <li
                    key={r.id}
                    className="rounded-lg border border-border flex flex-col sm:flex-row overflow-hidden"
                  >
                    <div className="flex-1 min-w-0 p-4 flex flex-col gap-2">
                      <RewardImage
                        url={r.image_url}
                        alt={title}
                        credit={(r.businesses as { name: string } | null)?.name}
                        className="aspect-video w-full"
                      />
                      <p className="font-semibold">
                        {title}
                        {kind && (
                          <Badge variant="outline" className="ml-2 align-middle">
                            {media.kinds[kind]}
                          </Badge>
                        )}
                      </p>
                      {desc && <p className="text-xs text-muted-foreground">{desc}</p>}
                      {(() => {
                        const biz = r.businesses as { name: string } | null;
                        const parts = [
                          biz?.name,
                          r.valid_until
                            ? REWARD_TERMS_TXT[lang].validUntil(formatDay(r.valid_until, lang))
                            : null,
                        ].filter(Boolean);
                        return parts.length ? (
                          <p className="text-xs text-muted-foreground">{parts.join(" · ")}</p>
                        ) : null;
                      })()}
                      <p className="text-xs text-muted-foreground flex items-start gap-1">
                        <MapPin className="size-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          {r.business_id
                            ? [
                                provinceName(rewardProvinceId(r)),
                                (() => {
                                  const a = pickupAddress(r.businesses?.location);
                                  return a ? rp.pickup(a) : rp.pickupUnknown;
                                })(),
                              ]
                                .filter(Boolean)
                                .join(" · ")
                            : rp.nationwide}
                        </span>
                      </p>
                    </div>
                    <div className="flex sm:flex-col items-center justify-between sm:justify-center gap-3 p-4 border-t-2 sm:border-t-0 sm:border-l-2 border-dashed border-border sm:w-36 shrink-0">
                      <span className="text-center">
                        <span className="block font-mono text-2xl font-bold tabular-nums">
                          {r.cost_points}
                        </span>
                        <span className="eyebrow text-muted-foreground">
                          {pt ? "pontos" : "points"}
                        </span>
                      </span>
                      <Button
                        size="sm"
                        className="bg-warning text-warning-foreground hover:bg-warning/90"
                        disabled={soldOut || balance < r.cost_points || busy === r.id}
                        onClick={() => redeem(r.id)}
                      >
                        {soldOut
                          ? pt
                            ? "Esgotado"
                            : "Sold out"
                          : busy === r.id
                            ? "…"
                            : pt
                              ? "Resgatar"
                              : "Redeem"}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {last && (
            <div
              role="status"
              className="mt-4 space-y-3 rounded-lg border border-primary p-4 text-center"
            >
              <p className="font-semibold">
                {last.duplicate ? ct.redeemedDuplicate : ct.redeemedTitle}
              </p>
              <CopyCodeRow
                label={ct.ekLabel}
                code={last.code}
                copyLabel={ct.copyEk}
                copiedText={ct.copied}
                failedText={ct.copyFailed}
              />
              {last.deliveredCode && (
                <CopyCodeRow
                  label={ct.deliveredLabel}
                  code={last.deliveredCode}
                  copyLabel={ct.copyDelivered}
                  copiedText={ct.copied}
                  failedText={ct.copyFailed}
                  help={ct.deliveredHelp}
                />
              )}
              <div className="flex flex-wrap justify-center gap-2">
                <Button asChild size="sm" variant="outline">
                  <Link to="/voucher/$rewardId" params={{ rewardId: last.redemptionId }}>
                    {ct.openVoucher}
                  </Link>
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setLast(null)}>
                  {ct.close}
                </Button>
              </div>
            </div>
          )}
          <h3 className="text-sm font-semibold mt-5 mb-2">
            {pt ? "Histórico de resgates" : "Redemption history"}
          </h3>
          {rq.data.redemptions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {pt ? "Ainda sem resgates." : "No redemptions yet."}
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {rq.data.redemptions.map((d) => {
                const rw = d.rewards as {
                  title_pt: string;
                  title_en: string | null;
                  valid_until: string | null;
                } | null;
                const expired = !d.used_at && isPastDay(rw?.valid_until);
                return (
                  <li key={d.id} className="py-2 flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <Link
                        to="/voucher/$rewardId"
                        params={{ rewardId: d.id }}
                        className="truncate underline-offset-2 hover:underline"
                      >
                        {(lang === "en" && rw?.title_en) || rw?.title_pt}
                      </Link>
                      <p className="text-xs text-muted-foreground font-mono tabular-nums">
                        {new Date(d.created_at).toLocaleDateString(pt ? "pt-PT" : "en-GB")} ·{" "}
                        {d.code}
                        {d.delivered_code && <> · {d.delivered_code}</>}
                        {rw?.valid_until && !d.used_at && (
                          <>
                            {" · "}
                            {expired ? (
                              <strong className="text-destructive">
                                {REWARD_TERMS_TXT[lang].expired}
                              </strong>
                            ) : (
                              REWARD_TERMS_TXT[lang].validUntil(formatDay(rw.valid_until, lang))
                            )}
                          </>
                        )}
                      </p>
                    </div>
                    <span className="font-mono font-semibold tabular-nums text-destructive">
                      -{d.cost_points}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </Card>
  );
}
