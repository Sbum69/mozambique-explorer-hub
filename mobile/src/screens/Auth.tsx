import { useState } from "react";
import { Switch, Alert } from "react-native";
import { usePreventScreenCapture } from "expo-screen-capture";
import { supabase as db } from "@/integrations/supabase/client";
import { confirm } from "@/components/confirm";
import { Box, Btn, Choice, Field, LinkRow, Page, Row, Txt } from "@/components/ui";
import { signUp, accept, check, getAuthCallbackUrl } from "@/services/account";
import { useApp } from "@/state/session";
import { useAction } from "@/hooks/data";
import { email, registration } from "@/utils/guards";
import { startTotpEnrollment, verifyCode, normaliseCode, type TotpEnrollment } from "@/lib/mfa";
import { web } from "@/navigation/links";
export function Documents() {
  const { t } = useApp();
  return (
    <>
      <LinkRow path="/terms" label={t("Termos e condições", "Terms and conditions")} />
      <LinkRow path="/privacy" label={t("Política de privacidade", "Privacy policy")} />
    </>
  );
}
export function Delete() {
  const { t, lang, logout } = useApp();
  const msg = t(
    "A sessão neste dispositivo será encerrada. No site, inicia sessão na conta certa e confirma em Definições → Privacidade → Apagar conta. Perderás o acesso, os favoritos e o progresso. Podem ser conservados registos anónimos de reservas e documentos do negócio. Resolve reservas futuras primeiro. Esta app não vende subscrições.",
    "This signs you out on this device. Sign in to the correct account on the website and confirm in Settings → Privacy → Delete account. You lose access, favourites and progress. Anonymised booking history and business records may remain. Resolve upcoming bookings first. This app sells no subscriptions.",
  );
  return (
    <>
      <Txt kind="note">{msg}</Txt>
      <Btn
        tone="danger"
        label={t("Apagar conta", "Delete account")}
        on={() =>
          confirm(
            t("Continuar no site?", "Continue on the website?"),
            msg,
            async () => {
              // A pending MFA or legal gate can have a session without a ready profile.
              if (await logout()) web("/settings#privacy");
            },
            lang === "pt",
          )
        }
      />
    </>
  );
}
export function Login() {
  usePreventScreenCapture();
  const { t, lang, setLang } = useApp();
  const { run, busy } = useAction();
  const [join, setJoin] = useState(false),
    [address, setAddress] = useState(""),
    [password, setPassword] = useState(""),
    [repeat, setRepeat] = useState(""),
    [name, setName] = useState(""),
    [user, setUser] = useState(""),
    [agreed, agree] = useState(false),
    [age, setAge] = useState(false);
  const valid = email.safeParse(address.trim()).success;
  const submit = () =>
    run(
      async () => {
        if (join) {
          if (await signUp(name, user, address.trim(), password, agreed, age)) {
            Alert.alert(
              t(
                "Confirma o email e volta para iniciar sessão.",
                "Confirm your email and return to sign in.",
              ),
            );
            setJoin(false);
            agree(false);
            setAge(false);
          }
        } else check(await db.auth.signInWithPassword({ email: address.trim(), password }));
        setPassword("");
        setRepeat("");
      },
      undefined,
      t(
        "Verifica os dados e a confirmação do email.",
        "Check your details and email confirmation.",
      ),
    );
  return (
    <>
      <Row>
        <Choice label="Português" active={lang === "pt"} on={() => setLang("pt")} />
        <Choice label="English" active={lang === "en"} on={() => setLang("en")} />
      </Row>
      <Box>
        <Txt kind="title">
          {join ? t("Criar conta", "Create account") : t("Iniciar sessão", "Sign in")}
        </Txt>
        {join && (
          <>
            <Field
              label={t("Nome a mostrar", "Display name")}
              value={name}
              onChangeText={setName}
              maxLength={80}
            />
            <Field
              label={t("Utilizador (3–30, sem espaços)", "Username (3–30, no spaces)")}
              value={user}
              onChangeText={setUser}
              autoCapitalize="none"
              maxLength={30}
            />
          </>
        )}
        <Field
          label="Email"
          value={address}
          autoComplete="email"
          autoCapitalize="none"
          keyboardType="email-address"
          onChangeText={setAddress}
          maxLength={254}
        />
        <Field
          label={t("Palavra-passe", "Password") + (join ? " (8+)" : "")}
          secureTextEntry
          autoComplete={join ? "new-password" : "current-password"}
          value={password}
          autoCapitalize="none"
          maxLength={128}
          onChangeText={setPassword}
        />
        {join && (
          <>
            <Field
              label={t("Repetir palavra-passe", "Repeat password")}
              value={repeat}
              secureTextEntry
              onChangeText={setRepeat}
              maxLength={128}
            />
            <Documents />
            <Txt>
              {t(
                "Tenho 18 anos ou autorização do responsável legal.",
                "I am 18 or older or have my legal guardian’s permission.",
              )}
            </Txt>
            <Switch
              accessibilityLabel={t("Idade e autorização", "Age and permission")}
              value={age}
              onValueChange={setAge}
            />
            <Txt>
              {t(
                "Aceito os Termos e li a Política de Privacidade.",
                "I agree to the Terms and have read the Privacy Policy.",
              )}
            </Txt>
            <Switch
              accessibilityLabel={t("Termos e privacidade", "Terms and privacy")}
              value={agreed}
              onValueChange={agree}
            />
          </>
        )}
        <Btn
          disabled={
            busy ||
            !valid ||
            !password.length ||
            (join && (!registration(name, user, password, agreed, age) || repeat !== password))
          }
          label={join ? t("Registar", "Register") : t("Entrar", "Sign in")}
          on={submit}
        />
        <Btn
          tone="plain"
          disabled={busy}
          label={
            join ? t("Já tenho conta", "I have an account") : t("Criar conta", "Create account")
          }
          on={() => {
            setJoin(!join);
            setPassword("");
            setRepeat("");
            agree(false);
            setAge(false);
          }}
        />
        {!join && (
          <>
            <LinkRow
              path="/forgot-password"
              label={t("Recuperar palavra-passe no site", "Reset password on the web")}
            />
            <Btn
              tone="plain"
              label={t("Reenviar confirmação", "Resend confirmation")}
              disabled={!valid || busy}
              on={() =>
                run(
                  async () =>
                    check(
                      await db.auth.resend({
                        type: "signup",
                        email: address.trim(),
                        options: { emailRedirectTo: getAuthCallbackUrl() },
                      }),
                    ),
                  t("Verifica o email.", "Check your email."),
                )
              }
            />
          </>
        )}
      </Box>
    </>
  );
}
export function Factor({ factor }: { factor?: string }) {
  usePreventScreenCapture();
  const { t, recheck } = useApp();
  const [setup, set] = useState<TotpEnrollment>();
  const [code, type] = useState("");
  const { busy, run } = useAction();
  return (
    <Box>
      <Txt kind="title">{t("Verificação em dois passos", "Two-step verification")}</Txt>
      {!factor && !setup ? (
        <Btn
          label={t("Configurar autenticador", "Set up authenticator")}
          disabled={busy}
          on={() => run(async () => set(await startTotpEnrollment()))}
        />
      ) : (
        <>
          {setup && (
            <>
              <Txt>
                {t(
                  "Introduz esta chave na aplicação de autenticação. Não a partilhes.",
                  "Enter this private key in your authenticator. Never share it.",
                )}
              </Txt>
              <Txt style={{ fontFamily: "Mono" }}>{setup.secret}</Txt>
            </>
          )}
          <Field
            label={t("Código de 6 dígitos", "6-digit code")}
            value={code}
            onChangeText={type}
            keyboardType="number-pad"
            maxLength={6}
            autoComplete="one-time-code"
          />
          <Btn
            label={t("Verificar", "Verify")}
            disabled={busy || !normaliseCode(code)}
            on={() =>
              run(async () => {
                await verifyCode(factor ?? setup!.factorId, code);
                set(undefined);
                type("");
                await recheck();
              })
            }
          />
        </>
      )}
    </Box>
  );
}
export function Gate({ gate, factor }: { gate: string; factor?: string }) {
  const { t, recheck, logout } = useApp();
  const { run, busy } = useAction();
  return (
    <Page tab title="Rovuma GO">
      {gate === "legal" ? (
        <>
          <Documents />
          <Btn
            disabled={busy}
            label={t(
              "Aceito os Termos e li a Política de Privacidade",
              "Accept terms and acknowledge privacy notice",
            )}
            on={() =>
              run(async () => {
                await accept();
                await recheck();
              })
            }
          />
        </>
      ) : gate === "error" ? (
        <>
          <Txt>{t("Não foi possível validar a conta.", "Unable to validate this account.")}</Txt>
          <Btn on={recheck} label={t("Tentar novamente", "Try again")} />
        </>
      ) : (
        <Factor factor={factor} />
      )}
      <Btn tone="plain" on={logout} label={t("Terminar sessão", "Sign out")} />
      <Delete />
    </Page>
  );
}
