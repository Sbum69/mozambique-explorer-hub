import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { useApp } from "@/state/session";
import { useAction, useData } from "@/hooks/data";
import { useProvinces } from "@/hooks/catalogue";
import { Page, Txt, Btn, Choice, Box, Field, Row, Result, LinkRow } from "@/components/ui";
import {
  fetchCommunityPost,
  fetchCommunityCategories,
  createCommunityPost,
  updateCommunityPost,
  type CommunityPost,
} from "@/lib/community";
import {
  COMMUNITY_CATEGORIES,
  submitCommunityExperience,
  type CommunityCategory,
} from "@/lib/community-experiences";
import { upload } from "@/services/media";
import { uuid } from "@/utils/guards";
export default function Compose() {
  const { uid, t } = useApp();
  const { free, id } = useLocalSearchParams<{ id?: string; free?: string }>();
  const q = useData(
    "post/" + id,
    () => fetchCommunityPost(id!),
    !!uid && uuid.safeParse(id).success,
  );
  if (!uid || (id && !uuid.safeParse(id).success))
    return (
      <Page>
        <LinkRow label={t("Conta", "Account")} on={() => router.push("/me")} />
      </Page>
    );
  if (id && q.data?.authorId !== uid)
    return (
      <Page>
        <Result q={q} empty />
      </Page>
    );
  return <Editor free={!id && free === "1"} post={id ? (q.data ?? undefined) : undefined} />;
}
function Editor({ free, post }: { free: boolean; post?: CommunityPost }) {
  const { t, uid, lang } = useApp();
  const p = useProvinces(),
    cat = useData("categories", fetchCommunityCategories, !free);
  const [title, name] = useState(post?.title ?? ""),
    [english, translate] = useState(""),
    [content, write] = useState(post?.content ?? ""),
    [desc, enter] = useState(""),
    [province, select] = useState(post?.provinceId ?? ""),
    [category, choose] = useState(post?.categoryId ?? ""),
    [place, type] = useState(""),
    [photo, pick] = useState<"camera" | "album" | "none">("none");
  const { run, busy } = useAction();
  const options = free
    ? COMMUNITY_CATEGORIES.slice(1).map((x) => ({ id: x.id, name: x.label }))
    : (cat.data ?? []);
  const submit = () =>
    run(
      async () => {
        if (free) {
          const imagePath =
            photo === "none" ? null : await upload(uid, "community-photos", photo === "camera");
          if (photo !== "none" && !imagePath) throw Error();
          await submitCommunityExperience(uid, {
            titlePt: title.trim(),
            titleEn: english.trim(),
            descriptionPt: content.trim(),
            descriptionEn: desc.trim(),
            location: place.trim(),
            provinceId: province,
            category: category as CommunityCategory,
            lat: null,
            lng: null,
            imagePath,
            imageUrl: null,
          });
        } else {
          const input = {
            title,
            content,
            provinceId: province,
            categoryId: category,
            destinationId: post?.destinationId,
            experienceId: post?.experienceId,
            routeId: post?.routeId,
          };
          if (post) await updateCommunityPost(post.id, input);
          else await createCommunityPost(input);
        }
        router.replace("/people");
      },
      t("Enviado para revisão", "Submitted for review"),
    );
  return (
    <Page title={free ? t("Atividade gratuita", "Free activity") : t("Publicação", "Post")}>
      <Txt>
        {t(
          "Partilha apenas conteúdos teus ou autorizados. Não publiques dados pessoais, abuso ou publicidade.",
          "Only share content you own or may use. No personal information, abuse or advertising.",
        )}
      </Txt>
      <LinkRow path="/terms" label={t("Regras da comunidade", "Community rules")} />
      <Field
        label={t("Título", "Title") + (free ? " · PT" : "")}
        value={title}
        onChangeText={name}
        maxLength={140}
      />
      <Field
        label={t("Texto", "Text") + (free ? " · PT" : "")}
        value={content}
        onChangeText={write}
        maxLength={2000}
        multiline
      />
      {free && (
        <Box>
          <Field label="Title · EN" value={english} onChangeText={translate} maxLength={140} />
          <Field
            label="Description · EN"
            multiline
            maxLength={2000}
            value={desc}
            onChangeText={enter}
          />
          <Field label={t("Local", "Location")} value={place} onChangeText={type} />
          <Txt>
            {t(
              "Foto opcional, pública após aprovação. Seleciona ao enviar.",
              "Optional photo, public after approval. Pick it when sending.",
            )}
          </Txt>
          <Row>
            {(["none", "camera", "album"] as const).map((x, i) => (
              <Choice
                key={x}
                active={x === photo}
                label={
                  [t("Sem foto", "No photo"), t("Câmara", "Camera"), t("Galeria", "Library")][i]
                }
                on={() => pick(x)}
              />
            ))}
          </Row>
        </Box>
      )}
      <Txt kind="tag">{t("Província", "Province")}</Txt>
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
      <Txt kind="tag">{t("Categoria", "Category")}</Txt>
      <Result q={free ? p : cat}>
        <Row>
          {options.map((x) => (
            <Choice
              key={x.id}
              label={x.name[lang]}
              active={category === x.id}
              on={() => choose(x.id)}
            />
          ))}
        </Row>
      </Result>
      <Btn
        disabled={
          busy ||
          !title.trim() ||
          !content.trim() ||
          !province ||
          !category ||
          (free && (!english.trim() || !desc.trim() || !place.trim()))
        }
        label={t("Enviar", "Submit")}
        on={submit}
      />
    </Page>
  );
}
