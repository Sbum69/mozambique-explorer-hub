import { useState } from "react";
import { router } from "expo-router";
import { supabase as db } from "@/integrations/supabase/client";
import { usePersonalPrefs, useApp } from "@/state/session";
import { useDestinations, useProvinces } from "@/hooks/catalogue";
import { useAction } from "@/hooks/data";
import { check } from "@/services/account";
import { confirm } from "@/components/confirm";
import { Btn, Choice, Field, Page, Result, Row, Txt } from "@/components/ui";
import { routeInterestMeta } from "@/lib/routes";
export default function Preferences() {
  const { uid, lang, t, account, recheck } = useApp();
  const prefs = usePersonalPrefs();
  const p = useProvinces(),
    d = useDestinations();
  const [code, set] = useState(prefs.provinces[0] ?? ""),
    [days, type] = useState(String(prefs.durationDays || 7)),
    [topics, change] = useState(prefs.interests);
  const { run, busy } = useAction();
  const save = (reset: boolean) =>
    run(
      async () => {
        const places = d.data?.filter((x) => x.province === code) ?? [];
        const place = places.find((x) => x.slug === account?.profile.province) ?? places[0];
        check(
          await db.rpc("save_my_preferences", {
            _province: reset ? "" : (place?.slug ?? code),
            _provinces: reset ? [] : [code],
            _duration_days: reset ? 0 : Number(days),
            _interests: reset ? [] : topics,
          }),
        );
        await recheck();
        router.replace("/plans");
      },
      t("Preferências guardadas", "Preferences saved"),
    );
  return (
    <Page title={t("A tua viagem", "Your trip")}>
      <Txt kind="title">{t("Escolhe uma província", "Pick one province")}</Txt>
      <Result q={p}>
        <Row>
          {p.data?.map((x) => (
            <Choice
              key={x.id}
              label={x.name[lang]}
              active={code === x.code}
              on={() => set(x.code)}
            />
          ))}
        </Row>
      </Result>
      <Field
        label={t("Dias (1–30)", "Days (1–30)")}
        keyboardType="number-pad"
        value={days}
        onChangeText={type}
        maxLength={2}
      />
      <Row>
        {["beach", "nature", "culture", "food", "adventure", "community"].map((x) => (
          <Choice
            key={x}
            label={routeInterestMeta(x).label[lang]}
            active={topics.includes(x)}
            on={() => change(topics.includes(x) ? topics.filter((v) => v !== x) : [...topics, x])}
          />
        ))}
      </Row>
      <Result q={d}>
        <Btn
          disabled={!uid || busy || !code || !/^([1-9]|[12]\d|30)$/.test(days)}
          label={t("Guardar", "Save")}
          on={() => save(false)}
        />
      </Result>
      {uid && (
        <Btn
          tone="danger"
          label={t("Limpar preferências", "Reset preferences")}
          on={() =>
            confirm(
              t("Limpar preferências?", "Clear preferences?"),
              "",
              () => save(true),
              lang === "pt",
            )
          }
        />
      )}
    </Page>
  );
}
