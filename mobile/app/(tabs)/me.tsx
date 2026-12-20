import { router } from "expo-router";
import { Page, Txt, LinkRow, Btn, Box, Row, Result } from "@/components/ui";
import { useApp, usePersonalPrefs } from "@/state/session";
import { Login, Documents } from "@/screens/Auth";
import { useData } from "@/hooks/data";
import { fetchMyPoints, levelFor } from "@/lib/points";
import { fetchMyFavorites, resolveFavoriteData } from "@/lib/favorites";
import { useExperiences, visit } from "@/hooks/catalogue";
import { recommendExperiences } from "@/lib/recommendations";
import { countMyUnread } from "@/lib/notifications";
import { support } from "@/navigation/links";
import { SUPPORT_EMAIL } from "@/lib/app-info";
function Panel() {
  const { uid, account, t, lang, logout } = useApp();
  const prefs = usePersonalPrefs();
  const p = useData("points", fetchMyPoints);
  const unread = useData("unread", () => countMyUnread(uid), true, 90000);
  const fav = useData("saved-names", async () => {
    const refs = await fetchMyFavorites();
    return { refs, info: await resolveFavoriteData(refs) };
  });
  const activities = useExperiences(!!prefs.provinces.length);
  const choices = recommendExperiences(activities.data ?? [], prefs, {}, 3);
  return (
    <>
      <Txt kind="hero">{account?.profile.display_name}</Txt>
      {account?.role !== "tourist" && (
        <Btn
          label={
            account?.role === "admin"
              ? t("Administração", "Administration")
              : t("O meu negócio", "Business dashboard")
          }
          on={() => router.push("/manage")}
        />
      )}
      {account?.role === "tourist" && !account.profile.province && (
        <Box>
          <Txt kind="title">{t("Para onde vais?", "Where are you going?")}</Txt>
          <Txt>
            {t(
              "Escolhe uma província para personalizar os roteiros.",
              "Choose a province to tailor your routes.",
            )}
          </Txt>
          <Btn label={t("Planear viagem", "Plan trip")} on={() => router.push("/preferences")} />
        </Box>
      )}
      <Box>
        <Result q={p}>
          {p.data && (
            <>
              <Txt kind="tag">{levelFor(p.data.total).current.name[lang]}</Txt>
              <Txt kind="title">
                {p.data.total} XP · {p.data.balance} {t("pontos", "points")}
              </Txt>
            </>
          )}
        </Result>
        <Row>
          <Btn
            label={t("Jogos e prémios", "Games and rewards")}
            on={() => router.push("/rewards")}
          />
          <Btn tone="plain" label={t("Reservas", "Bookings")} on={() => router.push("/bookings")} />
        </Row>
        <LinkRow
          label={t("Notificações", "Inbox") + (unread.data ? " · " + unread.data : "")}
          on={() => router.push("/inbox")}
        />
        <LinkRow
          label={t("Preferências de viagem", "Trip preferences")}
          on={() => router.push("/preferences")}
        />
      </Box>
      {!!choices.length && (
        <Box>
          <Txt kind="title">{t("Para ti", "For you")}</Txt>
          {choices.map(({ item }) => (
            <LinkRow
              key={item.id}
              label={item.title[lang]}
              on={() => visit("experience", item.id)}
            />
          ))}
        </Box>
      )}
      <Box>
        <Txt kind="title">{t("Favoritos", "Saved")}</Txt>
        <Result q={fav} empty={!fav.data?.refs.length}>
          {fav.data?.refs.map((ref) => {
            const key = ref.type + ":" + ref.id;
            const item = fav.data.info[key];
            const label =
              item?.name ?? (typeof item?.title === "string" ? item.title : item?.title?.[lang]);
            return label ? (
              <LinkRow
                key={key}
                label={label}
                on={() => visit(ref.type === "itinerary" ? "route" : ref.type, ref.id)}
              />
            ) : (
              <Txt key={key}>{t("Indisponível", "Unavailable")}</Txt>
            );
          })}
        </Result>
      </Box>
      <Btn tone="plain" label={t("Terminar sessão", "Sign out")} on={logout} />
    </>
  );
}
export default function Me() {
  const { account, t, recheck } = useApp();
  return (
    <Page tab refresh={account ? recheck : undefined}>
      <LinkRow
        label={t("Definições e privacidade", "Settings and privacy")}
        on={() => router.push("/settings")}
      />
      {account ? <Panel /> : <Login />}
      <Box>
        <Txt kind="title">{t("Guia de viagem", "Travel guide")}</Txt>
        <LinkRow
          on={() => router.push("/guide?section=history")}
          label={t("Cultura e história", "Culture and history")}
        />
        <LinkRow path="/news-alerts" label={t("Notícias e alertas", "News and alerts")} />
        <LinkRow
          on={() => router.push("/guide")}
          label={t("Informações úteis", "Travel information")}
        />
        <LinkRow path="/creditos" label={t("Créditos das fotografias", "Photo credits")} />
      </Box>
      <LinkRow
        label={t("Assistente de viagem", "Travel assistant")}
        on={() => router.push("/help")}
      />
      {account?.role === "tourist" && (
        <LinkRow label={t("Registar negócio", "Register business")} path="/business-register" />
      )}
      <Documents />
      <LinkRow label={SUPPORT_EMAIL} on={() => support("Rovuma GO")} />
    </Page>
  );
}
