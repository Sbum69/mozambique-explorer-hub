import { Page, Box, Txt, Result } from "@/components/ui";
import { useData } from "@/hooks/data";
import { useApp } from "@/state/session";
import { fetchImpactStats } from "@/lib/impact-stats";
export default function Impact() {
  const { t } = useApp();
  const q = useData("impact", fetchImpactStats);
  const s = q.data;
  return (
    <Page title={t("Impacto", "Impact")} refresh={q.refetch}>
      <Result q={q}>
        {s &&
          [
            [t("Reservas concluídas", "Completed bookings"), s.verified.completed_bookings],
            [t("Roteiros concluídos", "Completed routes"), s.verified.completed_routes],
            [t("Paragens com prova", "Stops with proof"), s.verified.stops_with_proof],
            [t("Negócios aprovados", "Approved businesses"), s.platform.approved_businesses],
            [
              t("Experiências comunitárias", "Community activities"),
              s.platform.community_experiences,
            ],
          ].map(([label, n]) => (
            <Box key={label}>
              <Txt kind="tag">{label}</Txt>
              <Txt kind="hero">{n}</Txt>
            </Box>
          ))}
      </Result>
    </Page>
  );
}
