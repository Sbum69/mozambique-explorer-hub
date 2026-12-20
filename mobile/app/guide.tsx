import { router, useLocalSearchParams } from "expo-router";
import { useApp } from "@/state/session";
import { intro, TOPICS, CATEGORIES, QUICK_TIPS } from "@/lib/guide";
import { Box, Txt, LinkRow, Page } from "@/components/ui";

export default function Guide() {
  const { lang, t } = useApp();
  const { section, id } = useLocalSearchParams<{ section?: string; id?: string }>();
  const culture = section === "history";
  const story = culture ? TOPICS.find((x) => x.id === id) : null;
  const topic = !culture ? CATEGORIES.find((x) => x.id === id) : null;
  const open = (value: string) =>
    router.push({
      pathname: "/guide",
      params: { section: culture ? "history" : "travel", id: value },
    });
  if (story)
    return (
      <Page title={story.title[lang]}>
        <Txt kind="tag">{story.date[lang]}</Txt>
        <Txt kind="accent">{story.subtitle[lang]}</Txt>
        {story.sections.map((x) => (
          <Box key={x.heading.pt}>
            <Txt kind="title">{x.heading[lang]}</Txt>
            <Txt>{x.body[lang]}</Txt>
          </Box>
        ))}
        <Txt kind="tag">{intro.didYouKnow[lang]}</Txt>
        <Txt>{story.fact[lang]}</Txt>
      </Page>
    );
  if (topic)
    return (
      <Page title={topic.title[lang]}>
        {topic.pills.map((p, i) => (
          <Box key={i}>
            <Txt kind="tag">{p.label[lang]}</Txt>
            <Txt>{p.value[lang]}</Txt>
          </Box>
        ))}
        {topic.subs.map((s, i) => (
          <Box key={i}>
            <Txt kind="title">{s.title[lang]}</Txt>
            {s.items.map((v, j) => (
              <Txt key={j}>• {v[lang]}</Txt>
            ))}
          </Box>
        ))}
        <LinkRow
          path="/useful-info"
          label={t("Guia completo e câmbio", "Full guide and currency converter")}
        />
      </Page>
    );
  return culture ? (
    <Page title={intro.pageTitle[lang]}>
      <Txt>{intro.heroDescription[lang]}</Txt>
      {TOPICS.map((x) => (
        <Box key={x.id}>
          <Txt kind="tag">{x.date[lang]}</Txt>
          <LinkRow label={x.title[lang]} note={x.short[lang]} on={() => open(x.id)} />
        </Box>
      ))}
      <LinkRow path="/culture-history" label={t("Guia ilustrado", "Illustrated guide")} />
    </Page>
  ) : (
    <Page title={t("Informações úteis", "Travel information")}>
      <Txt kind="note">
        {t(
          "Guia guardado no dispositivo. Confirma preços e regras atuais com fontes locais oficiais antes de viajar.",
          "Saved on this device. Check current prices and rules with official local sources before travelling.",
        )}
      </Txt>
      {CATEGORIES.map((x) => (
        <LinkRow key={x.id} label={x.title[lang]} on={() => open(x.id)} />
      ))}
      <LinkRow
        path="/useful-info"
        label={t("Guia completo e câmbio", "Full guide and currency converter")}
      />
      <Box>
        <Txt kind="title">{t("Dicas rápidas", "Quick tips")}</Txt>
        {QUICK_TIPS.map((x) => (
          <Txt key={x.pt}>• {x[lang]}</Txt>
        ))}
      </Box>
    </Page>
  );
}
