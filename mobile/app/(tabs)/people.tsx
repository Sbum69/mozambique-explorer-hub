import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { useData, useAction } from "@/hooks/data";
import { useBlocks } from "@/hooks/blocks";
import { useApp } from "@/state/session";
import { visit } from "@/hooks/catalogue";
import { fetchCommunityFeed } from "@/lib/community";
import { confirm } from "@/components/confirm";
import { Feed, Box, Field, Row, Btn, Choice, LinkRow, Txt, Result } from "@/components/ui";
export default function People() {
  const { uid, t, lang } = useApp();
  const [mine, show] = useState(false),
    [popular, sort] = useState(false),
    [search, type] = useState("");
  const q = useData("posts/" + mine + "/" + popular, () =>
    fetchCommunityFeed({
      authorId: mine ? uid : undefined,
      status: mine ? "all" : "published",
      sort: popular ? "popular" : "recent",
    }),
  );
  const { query, change } = useBlocks();
  const { run } = useAction();
  const rows =
    q.data?.filter(
      (p) =>
        query.data &&
        !query.data.includes(p.authorId) &&
        [p.title, p.content, p.authorName, p.provinceName?.[lang]]
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase()),
    ) ?? [];
  return (
    <Feed
      refresh={q.refetch}
      items={rows}
      header={
        <View style={{ gap: 14 }}>
          <Txt kind="hero">{t("Comunidade", "Community")}</Txt>
          <Field
            label={t("Procurar histórias", "Find stories")}
            value={search}
            onChangeText={type}
          />
          <Row>
            <Choice
              label={t("Recentes", "Recent")}
              active={!popular && !mine}
              on={() => {
                show(false);
                sort(false);
              }}
            />
            <Choice
              label={t("Populares", "Popular")}
              active={popular && !mine}
              on={() => {
                show(false);
                sort(true);
              }}
            />
            {!!uid && <Choice label={t("Minhas", "Mine")} active={mine} on={() => show(true)} />}
          </Row>
          {uid ? (
            <Row>
              <Btn label={t("Escrever", "Write")} on={() => router.push("/compose")} />
              <Btn
                tone="plain"
                label={t("Propor atividade", "Suggest activity")}
                on={() => router.push("/compose?free=1")}
              />
            </Row>
          ) : (
            <LinkRow
              label={t("Entrar para participar", "Sign in to participate")}
              on={() => router.push("/me")}
            />
          )}
          {!!query.data?.length && (
            <Btn
              tone="plain"
              label={t("Desbloquear autores neste dispositivo", "Unblock authors on this device")}
              on={() =>
                confirm(
                  t("Desbloquear todos?", "Unblock all?"),
                  "",
                  () => run(() => change()),
                  lang === "pt",
                )
              }
            />
          )}
        </View>
      }
      empty={
        <Result q={query}>
          <Result q={q} empty />
        </Result>
      }
      render={(p) => (
        <Box>
          <Txt kind="tag">
            {p.categoryName?.[lang]} · {p.provinceName?.[lang]}
          </Txt>
          <Txt kind="title">{p.title}</Txt>
          <Txt lines={4}>{p.content}</Txt>
          <LinkRow
            label={p.authorName}
            note={(mine ? p.status + " · " : "") + p.likes + t(" gostos", " likes")}
            on={() => visit("post", p.id)}
          />
        </Box>
      )}
    />
  );
}
