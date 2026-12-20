import { useState } from "react";
import { useApp } from "@/state/session";
import { useData, useAction } from "@/hooks/data";
import { Page, Field, Btn, Row, Box, LinkRow, Txt, Result } from "@/components/ui";
import { answer, type AssistantReply } from "@/lib/assistant/engine";
import { fetchFaq, fetchCatalogue, fetchSlots, rateAnswer } from "@/lib/assistant/faq";
import { formatPrice } from "@/lib/price";
import { SUPPORT_EMAIL } from "@/lib/app-info";
import { support } from "@/navigation/links";
export default function Help() {
  const { t, lang } = useApp();
  const q = useData("faq", fetchFaq);
  const [question, type] = useState(""),
    [reply, set] = useState<AssistantReply>(),
    [rated, mark] = useState(false);
  const { run, busy } = useAction();
  const ask = (text: string) =>
    run(async () => {
      set(
        await answer(
          text,
          lang,
          q.data!.filter((e) => e.active),
          {
            supportEmail: SUPPORT_EMAIL,
            catalogue: fetchCatalogue,
            slots: fetchSlots,
            formatPrice,
          },
        ),
      );
      mark(false);
    });
  return (
    <Page title={t("Assistente", "Travel help")}>
      <Txt>
        {t(
          "Pesquisa nas perguntas frequentes. Os preços e horários vêm do catálogo.",
          "Search frequently asked questions. Prices and times come from the catalogue.",
        )}
      </Txt>
      <Result q={q}>
        <Field
          label={t("A tua pergunta", "Your question")}
          value={question}
          onChangeText={type}
          maxLength={300}
        />
        <Btn
          disabled={busy || !question.trim()}
          label={t("Perguntar", "Ask")}
          on={() => ask(question)}
        />
        {reply && (
          <Box>
            <Txt>{reply.text}</Txt>
            {reply.entry && !rated && (
              <Row>
                {[true, false].map((v) => (
                  <Btn
                    key={String(v)}
                    tone="plain"
                    disabled={busy}
                    label={v ? t("Ajudou", "Helpful") : t("Não ajudou", "Not helpful")}
                    on={() =>
                      run(async () => {
                        await rateAnswer(reply.entry!.slug, v, lang);
                        mark(true);
                      })
                    }
                  />
                ))}
              </Row>
            )}
          </Box>
        )}
        {(
          reply?.suggestions ?? q.data?.filter((e) => e.active && e.kind === "faq").slice(0, 8)
        )?.map((x) => {
          const title = lang === "pt" ? x.qPt : x.qEn;
          return (
            <LinkRow
              key={x.slug}
              label={title}
              on={() => {
                type(title);
                void ask(title);
              }}
            />
          );
        })}
      </Result>
      <LinkRow label={SUPPORT_EMAIL} on={() => support("Rovuma GO")} />
    </Page>
  );
}
