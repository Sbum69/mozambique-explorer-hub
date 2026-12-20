import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { useData, useAction } from "@/hooks/data";
import { visit } from "@/hooks/catalogue";
import { useApp, usePersonalPrefs } from "@/state/session";
import {
  fetchPublicRoutes,
  fetchMyRoutes,
  routeCover,
  routeTitle,
  routeStopCount,
  personalizeRoutes,
  importRouteByCode,
} from "@/lib/routes";
import { Btn, Choice, Field, Feed, Box, Picture, Result, Row, Txt, LinkRow } from "@/components/ui";
export default function Plans() {
  const { uid, t, lang } = useApp();
  const prefs = usePersonalPrefs();
  const [mine, show] = useState(false),
    [search, type] = useState(""),
    [code, set] = useState("");
  const q = useData(mine ? "mine" : "routes", () =>
    mine ? fetchMyRoutes(uid) : fetchPublicRoutes(),
  );
  const { busy, run } = useAction();
  const data = (q.data ?? []).filter((r) =>
    [routeTitle(r, lang), r.province?.name[lang], r.code]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const groups: (typeof data)[] =
    mine || !prefs.provinces.length ? [data] : Object.values(personalizeRoutes(data, prefs));
  const labels =
    groups.length === 1
      ? [""]
      : [
          t("A tua seleção", "Your matches"),
          t("Outra duração", "Other lengths"),
          t("Na província", "In this province"),
          t("Outras regiões", "Other regions"),
        ];
  const items = groups.flatMap((rows, i) =>
    rows.map((r, j) => ({ ...r, label: j === 0 ? labels[i] : "" })),
  );
  return (
    <Feed
      items={items}
      refresh={q.refetch}
      empty={<Result q={q} empty />}
      header={
        <View style={{ gap: 14 }}>
          <Txt kind="hero">{t("Roteiros", "Routes")}</Txt>
          <Field
            label={t("Título, província ou código", "Title, province or code")}
            value={search}
            onChangeText={type}
          />
          {uid ? (
            <Row>
              <Choice label={t("Explorar", "Explore")} active={!mine} on={() => show(false)} />
              <Choice label={t("Os meus", "My plans")} active={mine} on={() => show(true)} />
              <Btn label={t("Criar", "Create")} on={() => router.push("/editor")} />
            </Row>
          ) : (
            <LinkRow
              label={t("Entrar para criar um roteiro", "Sign in to plan a trip")}
              on={() => router.push("/me")}
            />
          )}
          {mine && (
            <Box>
              <Field
                label={t("Código de importação", "Import code")}
                value={code}
                onChangeText={set}
                autoCapitalize="characters"
                maxLength={50}
              />
              <Btn
                disabled={busy || !code.trim()}
                label={t("Importar cópia privada", "Import private copy")}
                on={() =>
                  run(async () => {
                    const r = await importRouteByCode(code, uid);
                    set("");
                    visit("route", r.id);
                  })
                }
              />
            </Box>
          )}
        </View>
      }
      render={(r) => (
        <View style={{ gap: 12 }}>
          {!!r.label && <Txt kind="title">{r.label}</Txt>}
          <Box>
            <Picture source={routeCover(r)} />
            <Txt kind="tag">
              {r.province?.name[lang]} · {routeStopCount(r)} {t("paragens", "stops")}
            </Txt>
            <LinkRow
              label={routeTitle(r, lang)}
              note={
                r.requiresValidation
                  ? t("A validar", "Awaiting validation")
                  : r.durationDays + t(" dias", " days")
              }
              on={() => visit("route", r.id)}
            />
          </Box>
        </View>
      )}
    />
  );
}
