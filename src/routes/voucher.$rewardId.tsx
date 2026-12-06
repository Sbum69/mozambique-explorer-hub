import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useLang } from "@/contexts/LanguageContext";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LanguageToggle } from "@/components/LanguageToggle";
import { UserMenu } from "@/components/UserMenu";
import { useAuth } from "@/contexts/AuthContext";
import { requireAuthenticatedUser } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { BackButton } from "@/components/BackButton";
import { REWARD_CODES_TXT, REWARD_TERMS_TXT } from "@/lib/page-texts";
import { CopyCodeRow, RewardImage } from "@/components/RewardImage";
import { formatDay, isPastDay } from "@/lib/maputo-date";

export const Route = createFileRoute("/voucher/$rewardId")({
  ssr: false,
  beforeLoad: requireAuthenticatedUser,
  head: () => ({
    meta: [
      { title: "Resgate — EKAYA" },
      { name: "description", content: "Detalhe de uma recompensa resgatada com pontos EKAYA." },
      { property: "og:title", content: "Resgate — EKAYA" },
      {
        property: "og:description",
        content: "Detalhe de uma recompensa resgatada com pontos EKAYA.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: VoucherPage,
});

/** Shows one real redemption (the param is the redemption id). */
function VoucherPage() {
  const { rewardId } = useParams({ from: "/voucher/$rewardId" });
  const { lang } = useLang();
  const pt = lang === "pt";
  const { authUser } = useAuth();
  const ct = REWARD_CODES_TXT[lang];
  const q = useQuery({
    queryKey: ["redemption", authUser?.id, rewardId],
    enabled: !!authUser?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reward_redemptions")
        .select(
          "id, code, delivered_code, cost_points, created_at, used_at, rewards(title_pt, title_en, description_pt, description_en, valid_until, image_url, businesses(name))",
        )
        .eq("id", rewardId)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
  });
  const rw = q.data?.rewards as
    | {
        title_pt: string;
        title_en: string | null;
        description_pt: string | null;
        description_en: string | null;
        valid_until: string | null;
        image_url: string | null;
        businesses: { name: string } | null;
      }
    | null
    | undefined;

  return (
    <div className="min-h-screen bg-background">
      <main className="max-w-lg mx-auto px-4 py-8 space-y-4">
        <div className="flex items-center justify-between">
          <BackButton fallback="/gamification" />
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <LanguageToggle />
            <UserMenu />
          </div>
        </div>
        {q.isLoading ? (
          <Skeleton className="h-48 w-full" />
        ) : !q.data ? (
          <Card className="p-6 text-sm rounded-lg border-border shadow-none">
            {pt ? "Resgate não encontrado." : "Redemption not found."}
          </Card>
        ) : (
          <Card className="rounded-lg border-border shadow-none text-center overflow-hidden">
            <div className="p-6 space-y-3">
              <p className="eyebrow text-muted-foreground">{pt ? "Recompensa" : "Reward"}</p>
              <RewardImage
                url={rw?.image_url}
                alt={(lang === "en" && rw?.title_en) || rw?.title_pt || ""}
                credit={rw?.businesses?.name}
                className="mx-auto aspect-video w-full max-w-sm"
              />
              <h1 className="text-xl font-bold">
                {(lang === "en" && rw?.title_en) || rw?.title_pt}
              </h1>
              {((lang === "en" && rw?.description_en) || rw?.description_pt) && (
                <p className="text-sm text-muted-foreground">
                  {(lang === "en" && rw?.description_en) || rw?.description_pt}
                </p>
              )}
              {rw?.businesses?.name && (
                <p className="text-sm">
                  {pt ? "Válido em" : "Valid at"} <strong>{rw.businesses.name}</strong>
                </p>
              )}
            </div>
            <div className="border-t-2 border-dashed border-border p-6 space-y-3">
              <CopyCodeRow
                label={ct.ekLabel}
                code={q.data.code}
                copyLabel={ct.copyEk}
                copiedText={ct.copied}
                failedText={ct.copyFailed}
                large
              />
              {q.data.delivered_code && (
                <CopyCodeRow
                  label={ct.deliveredLabel}
                  code={q.data.delivered_code}
                  copyLabel={ct.copyDelivered}
                  copiedText={ct.copied}
                  failedText={ct.copyFailed}
                  help={ct.deliveredHelp}
                />
              )}
              {rw?.valid_until && (
                <p
                  className={`text-sm ${!q.data.used_at && isPastDay(rw.valid_until) ? "text-destructive font-medium" : "text-muted-foreground"}`}
                >
                  {!q.data.used_at && isPastDay(rw.valid_until)
                    ? `${REWARD_TERMS_TXT[lang].expired} · ${REWARD_TERMS_TXT[lang].expiredOn(formatDay(rw.valid_until, lang))}`
                    : REWARD_TERMS_TXT[lang].validUntil(formatDay(rw.valid_until, lang))}
                </p>
              )}
              <p
                className={`text-sm font-medium ${q.data.used_at ? "text-muted-foreground" : "text-primary"}`}
              >
                {q.data.used_at
                  ? `${pt ? "Já usado em" : "Already used on"} ${new Date(q.data.used_at).toLocaleString(pt ? "pt-PT" : "en-GB")}`
                  : pt
                    ? "Por usar — mostra este código no negócio."
                    : "Not used yet — show this code at the business."}
              </p>
              <p className="text-xs text-muted-foreground">{ct.singleUse}</p>
              <p className="font-mono text-xs tabular-nums text-muted-foreground">
                {new Date(q.data.created_at).toLocaleString(pt ? "pt-PT" : "en-GB")} · -
                {q.data.cost_points} {pt ? "pontos" : "points"}
              </p>
            </div>
          </Card>
        )}
      </main>
    </div>
  );
}
