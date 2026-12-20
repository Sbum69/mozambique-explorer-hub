import { useState } from "react";
import { Share, Alert } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useApp } from "@/state/session";
import { useData, useAction } from "@/hooks/data";
import { useExperiences } from "@/hooks/catalogue";
import { Page, Box, Txt, Choice, Field, Row, Btn, Result, LinkRow } from "@/components/ui";
import * as G from "@/lib/games";
import { gameText } from "@/data/game-text";
import { GAME_TASKS } from "@/data/game-tasks";
import { getTreasureStops } from "@/data/treasure-stops";
import { SAMPLE_ITINERARIES } from "@/data/itineraries";
import { upload } from "@/services/media";
import { site } from "@/integrations/supabase/client";
import { requestPreciseLocation } from "@/lib/geo";
import { maputoToday } from "@/lib/maputo-date";
import { nextDay } from "@/utils/guards";
export default function Challenge() {
  const { game } = useLocalSearchParams<{ game: string }>();
  const { uid, lang, t } = useApp();
  const q = useData("achievements", G.fetchAchievements, !!uid);
  const s = q.data?.state,
    g = s?.catalog.find((x) => x.key === game);
  if (!uid)
    return (
      <Page>
        <LinkRow label={t("Entrar", "Sign in")} on={() => router.push("/me")} />
      </Page>
    );
  return (
    <Page title={gameText["gameTitle_" + game]?.[lang] ?? "Quiz"}>
      <Result q={q} empty={!g}>
        {s &&
          g &&
          (s.completed[game] ? (
            <Txt>{t("Concluído", "Complete")}</Txt>
          ) : !G.isUnlocked(g, s.completed) ? (
            <Txt>{t("Bloqueado", "Locked")}</Txt>
          ) : g.verification === "quiz" ? (
            <Quiz game={game} />
          ) : GAME_TASKS[game] ? (
            <Task game={game} state={s} />
          ) : (
            <LinkRow label={t("Roteiros", "Routes")} on={() => router.push("/plans")} />
          ))}
      </Result>
    </Page>
  );
}
function Quiz({ game }: { game: string }) {
  const { lang, t } = useApp(),
    { run, busy } = useAction();
  const [attempt, start] = useState<Awaited<ReturnType<typeof G.startQuiz>>>(),
    [pos, index] = useState(0),
    [answer, choose] = useState<Awaited<ReturnType<typeof G.answerQuiz>>>();
  const q = attempt?.questions[pos];
  if (!attempt || !q)
    return (
      <Btn
        disabled={busy}
        label={t("Iniciar quiz", "Start quiz")}
        on={() =>
          run(async () => {
            const r = await G.startQuiz(game, lang);
            if (!r.questions?.length || !r.attempt_id) throw Error();
            start(r);
          })
        }
      />
    );
  return (
    <Box>
      <Txt kind="tag">
        {pos + 1} / {attempt.questions.length}
      </Txt>
      <Txt kind="title">{q.question}</Txt>
      {q.options.map((x, i) => (
        <Btn
          key={i}
          disabled={busy || !!answer}
          tone="plain"
          active={answer?.correct_index === i}
          label={x}
          on={() => run(async () => choose(await G.answerQuiz(attempt.attempt_id, q.id, i)))}
        />
      ))}
      {answer && (
        <>
          <Txt>
            {answer.correct
              ? t("Certo", "Correct")
              : t("Resposta correta", "Correct answer") + " · " + q.options[answer.correct_index]}
          </Txt>
          <Txt>{answer.explanation}</Txt>
          <Btn
            disabled={busy}
            label={
              pos + 1 < attempt.questions.length ? t("Seguinte", "Next") : t("Concluir", "Finish")
            }
            on={() => {
              if (pos + 1 < attempt.questions.length) {
                index(pos + 1);
                choose(undefined);
              } else
                void run(async () => {
                  const r = await G.finishQuiz(attempt.attempt_id);
                  Alert.alert(r.correct + " / " + r.total, r.xp_awarded + " XP");
                  router.back();
                });
            }}
          />
        </>
      )}
    </Box>
  );
}
function Task({ game, state }: { game: string; state: G.GameState }) {
  const { t, lang, uid } = useApp();
  const task = GAME_TASKS[game];
  const a = useExperiences(!!task.experience);
  const { busy, run } = useAction();
  const [detail, set] = useState(""),
    [extra, write] = useState(""),
    [note, type] = useState(""),
    [shared, mark] = useState(false),
    [gps, opt] = useState(false);
  const done = state.steps.filter((x) => x.gameKey === game).map((x) => x.stepRef);
  const today = maputoToday();
  const valid =
    (!task.note || note.trim().length >= task.note) &&
    (!task.share || shared) &&
    (!task.word || (detail.trim().length >= 2 && extra.trim().length >= 2)) &&
    (!task.event || (detail.trim().length >= 3 && !!extra)) &&
    (!task.timeOfDay ||
      (!!detail &&
        /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(extra) &&
        (detail === "sunrise"
          ? +extra.slice(0, 2) >= 4 && +extra.slice(0, 2) <= 9
          : +extra.slice(0, 2) >= 16 && +extra.slice(0, 2) <= 21))) &&
    (!(task.stops || task.itinerary || task.experience) || !!detail);
  const submit = () =>
    run(async () => {
      const path = task.photo ? await upload(uid, "game-proofs", true) : null;
      if (task.photo && !path) return;
      const details: Record<string, string> = {};
      if (note.trim()) details.note = note.trim();
      const key = task.experience
        ? "experience"
        : task.itinerary
          ? "itinerary"
          : task.word
            ? "word"
            : task.timeOfDay
              ? "timeOfDay"
              : task.event
                ? "event"
                : null;
      if (key) details[key] = [detail, extra].join(" ").trim().slice(0, 200);
      const r = await G.submitGameStep(
        game,
        task.stops || task.timeOfDay ? detail : null,
        path,
        details,
        path && gps ? await requestPreciseLocation() : null,
      );
      Alert.alert(
        t("Registado", "Recorded"),
        r.progress + " / " + r.total + " · " + r.xp_awarded + " XP",
      );
      router.back();
    });
  return (
    <Box>
      <Txt>{gameText["gameDetail_" + game]?.[lang]}</Txt>
      {task.stops &&
        getTreasureStops(game)
          .filter((s) => !done.includes(s.id))
          .map((s) => (
            <Choice
              key={s.id}
              active={detail === s.id}
              label={((lang === "en" && s.nameEn) || s.name) + " · " + s.place}
              on={() => set(s.id)}
            />
          ))}
      {task.experience && (
        <Result q={a} empty={!a.data?.length}>
          {a.data?.map((x) => (
            <Choice
              key={x.id}
              label={x.title[lang]}
              active={detail === x.title[lang]}
              on={() => set(x.title[lang])}
            />
          ))}
        </Result>
      )}
      {task.itinerary &&
        SAMPLE_ITINERARIES.flatMap((r) =>
          r.route.map((s) => {
            const text = (lang === "pt" ? r.name : r.nameEn) + " · " + (s.name ?? s.title ?? s.id);
            return (
              <Choice
                key={r.id + s.id}
                active={text === detail}
                label={text}
                on={() => set(text)}
              />
            );
          }),
        )}
      {task.word && (
        <>
          <Field label={t("Palavra", "Word")} value={detail} onChangeText={set} />
          <Field label={t("Significado", "Meaning")} value={extra} onChangeText={write} />
        </>
      )}
      {task.timeOfDay && (
        <>
          <Row>
            {["sunrise", "sunset"].map((m, i) => (
              <Choice
                key={m}
                active={detail === m}
                label={i ? t("Pôr do sol", "Sunset") : t("Amanhecer", "Sunrise")}
                on={() => set(m)}
              />
            ))}
          </Row>
          <Field label="HH:MM · 04–09 / 16–21" maxLength={5} value={extra} onChangeText={write} />
        </>
      )}
      {task.event && (
        <>
          <Field label={t("Evento", "Event")} value={detail} onChangeText={set} />
          <Row>
            {Array.from({ length: 7 }, (_, i) => nextDay(today, -i)).map((d) => (
              <Choice key={d} label={d} active={extra === d} on={() => write(d)} />
            ))}
          </Row>
        </>
      )}
      {task.share && (
        <Btn
          label={shared ? t("Partilhado", "Shared") : t("Partilhar", "Share")}
          on={() =>
            run(async () => {
              const r = await Share.share({
                message: [detail, gameText["gameTitle_" + game][lang], site].join("\n"),
              });
              mark(r.action === Share.sharedAction);
            })
          }
        />
      )}
      {!!task.note && (
        <Field
          value={note}
          onChangeText={type}
          multiline
          maxLength={1000}
          label={t("Nota · mínimo ", "Note · minimum ") + task.note}
        />
      )}
      {task.photo && (
        <>
          <Txt kind="note">
            {t(
              "Opcional. Envia a posição uma vez com a foto para verificar a distância.",
              "Optional. Send a one-time position with your photo to verify distance.",
            )}
          </Txt>
          <Choice
            active={gps}
            label={t("Incluir localização", "Include location")}
            on={() => opt(!gps)}
          />
        </>
      )}
      <Btn
        disabled={!valid || busy}
        label={task.photo ? t("Fotografar e enviar", "Take and send photo") : t("Enviar", "Send")}
        on={submit}
      />
    </Box>
  );
}
