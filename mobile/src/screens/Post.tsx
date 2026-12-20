import { useState } from "react";
import { router } from "expo-router";
import { useApp } from "@/state/session";
import { useBlocks } from "@/hooks/blocks";
import { useAction, useData } from "@/hooks/data";
import { confirm } from "@/components/confirm";
import { Page, Txt, Btn, Choice, Box, Field, Row, LinkRow, Result } from "@/components/ui";
import {
  fetchCommunityPost,
  reportCommunityPost,
  toggleReaction,
  deleteCommunityPost,
  type ReportReason,
} from "@/lib/community";
import { ShareItem } from "@/components/Catalogue";
import { visit } from "@/hooks/catalogue";
export function Post({ id }: { id: string }) {
  const { uid, t, lang } = useApp();
  const q = useData("post/" + id, () => fetchCommunityPost(id));
  const p = q.data;
  const { query, change } = useBlocks();
  const { run, busy } = useAction();
  const [reason, pick] = useState<ReportReason>(),
    [comment, set] = useState("");
  if (
    !p ||
    !query.data ||
    query.data.includes(p.authorId) ||
    (p.status !== "published" && p.authorId !== uid)
  )
    return (
      <Page>
        <Result q={query}>
          <Result q={q} empty />
        </Result>
      </Page>
    );
  return (
    <Page refresh={q.refetch}>
      <Txt kind="tag">
        {p.authorName} · {p.provinceName?.[lang]}
      </Txt>
      <Txt kind="hero">{p.title}</Txt>
      <Txt>{p.content}</Txt>
      {p.routeId && p.routeTitle && (
        <LinkRow label={p.routeTitle} on={() => visit("route", p.routeId!)} />
      )}
      {p.experienceId && p.experienceTitle && (
        <LinkRow label={p.experienceTitle} on={() => visit("experience", p.experienceId!)} />
      )}
      {p.status === "published" && (
        <Row>
          {(["like", "dislike"] as const).map((v) => (
            <Btn
              tone="plain"
              active={p.myReaction === v}
              key={v}
              label={
                v === "like"
                  ? t("Gosto", "Like") + " " + p.likes
                  : t("Não gosto", "Dislike") + " " + p.dislikes
              }
              disabled={busy}
              on={() => (uid ? run(() => toggleReaction(id, v)) : router.push("/me"))}
            />
          ))}
          <ShareItem title={p.title} path={"/community/" + id} />
        </Row>
      )}
      {uid === p.authorId ? (
        <>
          <Btn
            label={t("Editar", "Edit")}
            on={() => router.push({ pathname: "/compose", params: { id } })}
          />
          <Btn
            tone="danger"
            label={t("Eliminar", "Delete")}
            on={() =>
              confirm(
                p.title,
                t("Apagar publicação?", "Delete post?"),
                () =>
                  run(async () => {
                    await deleteCommunityPost(id);
                    router.replace("/people");
                  }),
                lang === "pt",
              )
            }
          />
        </>
      ) : (
        <Box>
          <Btn
            tone="danger"
            disabled={busy}
            label={t("Bloquear autor neste dispositivo", "Block author on this device")}
            on={() =>
              run(async () => {
                await change(p.authorId);
                router.replace("/people");
              })
            }
          />
          {uid ? (
            <>
              <Txt kind="title">{t("Denunciar publicação", "Report post")}</Txt>
              <Row>
                {(["spam", "inappropriate", "misleading", "offensive", "other"] as const).map(
                  (v, i) => (
                    <Choice
                      key={v}
                      label={
                        lang === "en"
                          ? v
                          : ["Spam", "Inadequado", "Enganador", "Ofensivo", "Outro"][i]
                      }
                      active={reason === v}
                      on={() => pick(v)}
                    />
                  ),
                )}
              </Row>
              <Field
                label={t("Detalhes opcionais", "Optional details")}
                value={comment}
                onChangeText={set}
                multiline
                maxLength={500}
              />
              <Btn
                label={t("Enviar denúncia", "Submit report")}
                disabled={!reason || busy}
                on={() =>
                  run(
                    async () => {
                      await reportCommunityPost(id, reason!, comment);
                      pick(undefined);
                      set("");
                    },
                    t("Denúncia enviada", "Report sent"),
                  )
                }
              />
            </>
          ) : (
            <LinkRow
              label={t("Entrar para denunciar", "Sign in to report")}
              on={() => router.push("/me")}
            />
          )}
        </Box>
      )}
    </Page>
  );
}
