import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { Box, Btn, Choice, Field, LinkRow, Page, Result, Row, Txt } from "@/components/ui";
import { useApp } from "@/state/session";
import { useData, useAction } from "@/hooks/data";
import { useCatalogue, useDestinations, useProvinces, type Kind } from "@/hooks/catalogue";

import * as R from "@/lib/routes";
import { uuid } from "@/utils/guards";
export default function Editor() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { uid, t } = useApp();
  const q = useData("plan/" + id, () => R.fetchRouteById(id!), !!uid && uuid.safeParse(id).success);
  if (!uid || (id && !uuid.safeParse(id).success))
    return (
      <Page>
        <LinkRow label={t("Conta", "Account")} on={() => router.push("/me")} />
      </Page>
    );
  if (id && q.data?.ownerId !== uid)
    return (
      <Page>
        <Result q={q} empty />
      </Page>
    );
  return <Form route={q.data ?? undefined} />;
}
function Form({ route: r }: { route?: R.ItineraryRoute }) {
  const { uid, t, lang } = useApp(),
    { run, busy } = useAction();
  const [title, name] = useState(r?.title ?? ""),
    [desc, write] = useState(r?.description ?? ""),
    [province, select] = useState(r?.provinceId ?? "");
  const [days, set] = useState<R.RouteDayInput[]>(
    r?.days.map((d) => ({ ...d, stops: d.stops.map(R.stopToInput) })) ?? [{ stops: [] }],
  );
  const [index, pick] = useState(0),
    [kind, filter] = useState<Kind>("place"),
    [search, type] = useState("");
  const p = useProvinces(),
    d = useDestinations(),
    { items, q } = useCatalogue(kind);
  const [names, saveNames] = useState<Record<string, string>>({});
  const stops = days[index]?.stops ?? [];
  function change(next: R.RouteStopInput[]) {
    set(days.map((day, i) => (i === index ? { ...day, stops: next } : day)));
  }
  function save() {
    return run(async () => {
      const input: R.RouteInput = {
        title: title.trim(),
        description: desc.trim() || null,
        provinceId: province || null,
        isPublic: r?.isPublic ?? false,
        days,
        titleEn: r?.titleEn,
        descriptionEn: r?.descriptionEn,
        subtitlePt: r?.subtitle.pt,
        subtitleEn: r?.subtitle.en,
        interests: r?.interests,
        intensity: r?.intensity,
        sourceRouteId: r?.sourceRouteId,
      };
      const saved = r ? await R.updateRoute(r.id, input) : await R.createRoute(input, uid);
      router.replace({ pathname: "/item", params: { kind: "route", id: saved.id } });
    });
  }
  return (
    <Page title={t("Planear", "Plan a trip")}>
      <Field label={t("Título", "Title")} value={title} onChangeText={name} />
      <Field
        multiline
        maxLength={1500}
        label={t("Descrição", "Description")}
        value={desc}
        onChangeText={write}
      />
      <Result q={p}>
        <Row>
          {p.data?.map((x) => (
            <Choice
              key={x.id}
              label={x.name[lang]}
              active={province === x.id}
              on={() => select(x.id)}
            />
          ))}
        </Row>
      </Result>
      <Box>
        <Row>
          {days.map((day, i) => (
            <Choice
              key={i}
              label={
                (day.isUnassigned ? t("Por atribuir", "Unassigned") : t("Dia ", "Day ") + (i + 1)) +
                " · " +
                day.stops.length
              }
              active={i === index}
              on={() => pick(i)}
            />
          ))}
          <Btn
            label={t("+ Dia", "+ Day")}
            disabled={days.length >= 30}
            on={() => {
              set([...days, { stops: [] }]);
              pick(days.length);
            }}
          />
        </Row>
        {stops.map((s, i) => (
          <View key={i} style={{ gap: 8 }}>
            <Txt>
              {i + 1}. {names[s.refId] ?? s.title ?? s.refId}
            </Txt>
            <Row>
              {i > 0 && (
                <Btn
                  tone="plain"
                  label={t("Subir", "Move up")}
                  on={() => {
                    const next = stops.slice();
                    next.splice(i, 1);
                    next.splice(i - 1, 0, s);
                    change(next);
                  }}
                />
              )}
              <Btn
                tone="danger"
                label={t("Retirar", "Remove")}
                on={() => change(stops.filter((_, j) => i !== j))}
              />
            </Row>
          </View>
        ))}
        {!stops.length && days.length > 1 && (
          <Btn
            tone="danger"
            label={t("Retirar dia vazio", "Remove empty day")}
            on={() => {
              set(days.filter((_, j) => index !== j));
              pick(0);
            }}
          />
        )}
      </Box>
      <Txt kind="title">{t("Adicionar paragem", "Add a stop")}</Txt>
      <Row>
        {(["place", "experience", "community"] as const).map((k, i) => (
          <Choice
            key={k}
            label={[t("Destino", "Place"), t("Atividade", "Activity"), t("Grátis", "Free")][i]}
            active={kind === k}
            on={() => filter(k)}
          />
        ))}
      </Row>
      <Field
        label={t("Pesquisar ou escrever paragem própria", "Search or type a custom stop")}
        value={search}
        onChangeText={type}
      />
      {search.trim() && (
        <Btn
          tone="plain"
          label={t("Adicionar só o título", "Add title only")}
          on={() => {
            change([...stops, { kind: "custom", refId: "", title: search.trim() }]);
            type("");
          }}
        />
      )}
      <Result q={q}>
        {items
          .filter((x) => x.title.toLowerCase().includes(search.toLowerCase()))
          .slice(0, 8)
          .map((x) => (
            <LinkRow
              key={x.id}
              label={"+ " + x.title}
              on={() => {
                const refId = kind === "place" ? d.data?.find((y) => y.slug === x.id)?.id : x.id;
                if (!refId) return;
                saveNames({ ...names, [refId]: x.title });
                change([
                  ...stops,
                  {
                    kind:
                      kind === "place"
                        ? "destination"
                        : kind === "experience"
                          ? "experience"
                          : "community",
                    refId,
                  },
                ]);
                type("");
              }}
            />
          ))}
      </Result>
      <Btn
        disabled={busy || !title.trim() || !province || days.some((day) => !day.stops.length)}
        label={
          r
            ? t("Guardar alterações", "Save changes")
            : t("Guardar roteiro privado", "Save private route")
        }
        on={save}
      />
    </Page>
  );
}
