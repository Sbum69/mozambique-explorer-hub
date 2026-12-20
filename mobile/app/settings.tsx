import { useState } from "react";
import { Linking, Switch, Alert } from "react-native";
import { router } from "expo-router";
import { confirm } from "@/components/confirm";
import { Box, Btn, Choice, LinkRow, Field, Row, Page, Txt, Picture } from "@/components/ui";
import { useApp } from "@/state/session";
import { useAction } from "@/hooks/data";
import { Delete, Documents, Factor } from "@/screens/Auth";
import { removeTotp, getVerifiedTotp } from "@/lib/mfa";
import { saveProfile } from "@/services/account";
import { submitFeedback } from "@/lib/feedback";
import { exportData } from "@/services/export";
import { support } from "@/navigation/links";
import { upload } from "@/services/media";
import { supabase as db, backend } from "@/integrations/supabase/client";
import Constants from "expo-constants";
function PrivateSettings() {
  const { account, uid, lang, t, recheck } = useApp();
  const profile = account!.profile;
  const [name, set] = useState(profile.display_name ?? ""),
    [phone, change] = useState(profile.phone ?? ""),
    [comment, type] = useState(""),
    [stars, rate] = useState<number>();
  const { run, busy } = useAction();
  const groups = [
    { label: t("Comunidade", "Community"), keys: ["community", "experience"] },
    { label: t("Roteiros", "Itineraries"), keys: ["route", "itinerary"] },
    {
      label: t("Promoções, eventos e prémios", "Promotions, events and rewards"),
      keys: ["promo", "event", "reward"],
    },
  ];
  const muted = profile.muted_notification_types ?? [];
  const save = async (patch: Parameters<typeof saveProfile>[1]) => {
    await saveProfile(uid, patch);
    await recheck();
  };
  const avatar = async (remove: boolean) => {
    const path = remove ? null : await upload(uid, "avatars", false);
    if (!path && !remove) return;
    await save({
      avatar_url: path ? db.storage.from("avatars").getPublicUrl(path).data.publicUrl : null,
    });
    const prefix = backend + "/storage/v1/object/public/avatars/";
    if (profile.avatar_url?.startsWith(prefix + uid + "/")) {
      const old = profile.avatar_url.slice(prefix.length);
      if (/^[a-f0-9-]+\/[a-zA-Z0-9._-]+$/.test(old)) await db.storage.from("avatars").remove([old]);
    }
  };
  return (
    <>
      <Box>
        <Txt kind="title">{t("Perfil", "Profile")}</Txt>
        <Txt>{account!.mail}</Txt>
        <Picture source={profile.avatar_url} height={150} />
        <Btn
          tone="plain"
          label={t("Escolher foto pública", "Choose public avatar")}
          disabled={busy}
          on={() => run(() => avatar(false))}
        />
        {profile.avatar_url && (
          <Btn
            tone="danger"
            label={t("Remover foto", "Remove photo")}
            disabled={busy}
            on={() =>
              confirm(
                t("Remover foto?", "Remove photo?"),
                "",
                () => run(() => avatar(true)),
                lang === "pt",
              )
            }
          />
        )}
        <Field
          label={t("Nome a mostrar", "Display name")}
          value={name}
          onChangeText={set}
          maxLength={80}
        />
        <Field
          label={t("Telefone opcional", "Optional phone")}
          value={phone}
          keyboardType="phone-pad"
          onChangeText={change}
          maxLength={24}
        />
        <Btn
          label={t("Guardar perfil", "Save profile")}
          disabled={
            busy || name.trim().length < 2 || (!!phone && !/^\+?[\d ()-]{6,24}$/.test(phone))
          }
          on={() =>
            run(
              () => save({ display_name: name.trim(), phone: phone.trim() || null }),
              t("Guardado", "Saved"),
            )
          }
        />
      </Box>
      <Box>
        <Txt kind="title">{t("Notificações na app", "In-app notifications")}</Txt>
        <Txt kind="note">
          {t("As reservas e a segurança ficam ativas.", "Booking and safety notices stay on.")}
        </Txt>
        {groups.map((g) => (
          <Row key={g.label}>
            <Switch
              disabled={busy}
              accessibilityLabel={g.label}
              value={!g.keys.some((k) => muted.includes(k))}
              onValueChange={(on) =>
                void run(() =>
                  save({
                    muted_notification_types: on
                      ? muted.filter((k) => !g.keys.includes(k))
                      : [...new Set([...muted, ...g.keys])],
                  }),
                )
              }
            />
            <Txt>{g.label}</Txt>
          </Row>
        ))}
      </Box>
      <Box>
        <LinkRow path="/forgot-password" label={t("Recuperar palavra-passe", "Reset password")} />
        {account!.mfa ? (
          account!.role === "admin" ? (
            <Txt>
              {t("Autenticação em dois passos obrigatória", "Two-step verification required")}
            </Txt>
          ) : (
            <Btn
              tone="danger"
              disabled={busy}
              label={t("Desativar segundo fator", "Remove second factor")}
              on={() =>
                confirm(
                  t("Desativar proteção?", "Remove protection?"),
                  "",
                  () =>
                    run(async () => {
                      const f = await getVerifiedTotp();
                      if (f) await removeTotp(f.id);
                      await recheck();
                    }),
                  lang === "pt",
                )
              }
            />
          )
        ) : (
          <Factor />
        )}
      </Box>
      <Box>
        <Txt kind="title">{t("Os teus dados", "Your data")}</Txt>
        <Btn
          disabled={busy}
          label={t("Exportar dados em JSON", "Export data as JSON")}
          on={() =>
            confirm(
              t("Exportar?", "Export?"),
              t(
                "Contém dados privados. Escolhe um destino seguro.",
                "Contains private information. Choose a safe destination.",
              ),
              () => run(() => exportData(uid)),
              lang === "pt",
              false,
            )
          }
        />
        <Delete />
      </Box>
      <Box>
        <Txt kind="title">{t("Avaliar a app", "Rate your experience")}</Txt>
        <Row>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Choice key={i} label={String(i)} active={i === stars} on={() => rate(i)} />
          ))}
        </Row>
        <Field
          label={t("Comentário", "Feedback")}
          value={comment}
          onChangeText={type}
          multiline
          maxLength={1000}
        />
        <Btn
          disabled={busy || stars === undefined || comment.trim().length < 3}
          label={t("Enviar", "Send")}
          on={() =>
            run(
              async () => {
                await submitFeedback({
                  rating: stars!,
                  comment: comment.trim(),
                  page: "/settings",
                  lang,
                });
                type("");
                rate(undefined);
              },
              t("Recebido", "Received"),
            )
          }
        />
      </Box>
    </>
  );
}
export default function Settings() {
  const { t, theme, setTheme, lang, setLang, uid } = useApp();
  return (
    <Page title={t("Definições", "Settings")}>
      <Row>
        <Choice label="Português" active={lang === "pt"} on={() => setLang("pt")} />
        <Choice label="English" active={lang === "en"} on={() => setLang("en")} />
      </Row>
      <Row>
        {(["system", "light", "dark"] as const).map((k, i) => (
          <Choice
            key={k}
            label={[t("Sistema", "System"), t("Claro", "Light"), t("Escuro", "Dark")][i]}
            active={k === theme}
            on={() => setTheme(k)}
          />
        ))}
      </Row>
      {uid ? (
        <PrivateSettings />
      ) : (
        <LinkRow label={t("Entrar", "Sign in")} on={() => router.push("/me")} />
      )}
      <Box>
        <Txt kind="title">{t("Privacidade", "Privacy")}</Txt>
        <Txt>
          {t(
            "Sem rastreio publicitário, análises opcionais ou notificações push. Podes retirar o acesso à localização e à câmara no dispositivo.",
            "No ad tracking, optional analytics or push notifications. Revoke location and camera permissions in device settings.",
          )}
        </Txt>
        <Btn
          tone="plain"
          label={t("Permissões", "Permissions")}
          on={() =>
            Linking.openSettings().catch(() =>
              Alert.alert(
                "Rovuma GO",
                t("Abre as definições do dispositivo.", "Open device settings."),
              ),
            )
          }
        />
        <Documents />
        {[
          t("Acesso e exportação", "Data access and export"),
          t("Corrigir dados", "Correct data"),
          t("Apagar dados ou retirar consentimento", "Erase data or withdraw consent"),
        ].map((label) => (
          <LinkRow
            key={label}
            label={label}
            note={t("Pedido por email", "Request by email")}
            on={() => support(label)}
          />
        ))}
        {!uid && <Delete />}
      </Box>
      <Txt kind="note">Rovuma GO · {Constants.expoConfig?.version}</Txt>
    </Page>
  );
}
