import { useRef, useState } from "react";
import { router } from "expo-router";
import { Alert } from "react-native";
import { randomUUID } from "expo-crypto";
import { usePreventScreenCapture } from "expo-screen-capture";
import { useData, useAction } from "@/hooks/data";
import { useApp } from "@/state/session";
import { confirm } from "@/components/confirm";
import { Page, Box, Txt, Row, Btn, Choice, Result, LinkRow } from "@/components/ui";
import { fetchMyPoints, REASON_LABELS } from "@/lib/points";
import * as G from "@/lib/games";
import { gameText } from "@/data/game-text";
import { useProvinces } from "@/hooks/catalogue";
export default function Rewards() {
  usePreventScreenCapture();
  const { uid, t, lang } = useApp();
  const [tab, set] = useState(0);
  const { run, busy } = useAction();
  const points = useData("points", fetchMyPoints, !!uid),
    ach = useData("achievements", G.fetchAchievements, !!uid && (tab === 0 || tab === 1)),
    rw = useData("rewards", G.fetchRewards, !!uid && tab === 2),
    board = useData("board", G.fetchLeaderboard, !!uid && tab === 3);
  const provinces = useProvinces();
  const s = ach.data?.state;
  const requests = useRef<Record<string, string>>({});
  if (!uid)
    return (
      <Page>
        <LinkRow label={t("Entrar", "Sign in")} on={() => router.push("/me")} />
      </Page>
    );
  return (
    <Page
      title={t("Passaporte", "Passport")}
      refresh={async () => {
        await Promise.all([points.refetch(), [ach, ach, rw, board, points][tab].refetch()]);
      }}
    >
      <Result q={points}>
        <Txt kind="title">
          {points.data?.total} XP · {points.data?.balance} {t("pontos", "points")}
        </Txt>
      </Result>
      <Row>
        {[
          t("Jogos", "Games"),
          t("Selos", "Badges"),
          t("Prémios", "Rewards"),
          t("Ranking", "Ranking"),
          t("Histórico", "History"),
        ].map((x, i) => (
          <Choice key={i} label={x} active={i === tab} on={() => set(i)} />
        ))}
      </Row>
      {tab === 0 && (
        <Result q={ach} empty={!s?.catalog.length}>
          {s?.catalog.map((g) => {
            const passport = g.key.startsWith("pp-") || g.key === "gv",
              province = provinces.data?.find((x) => x.id === g.provinceId)?.name[lang];
            const title =
              gameText["gameTitle_" + g.key]?.[lang] ??
              [
                passport
                  ? t("Passaporte", "Passport")
                  : g.verification === "quiz"
                    ? "Quiz"
                    : g.category,
                province ?? g.key,
              ].join(" · ");
            const available = G.isUnlocked(g, s.completed),
              done = !!s.completed[g.key];
            return (
              <Box key={g.key}>
                <Txt kind="tag">
                  {g.xp} XP ·{" "}
                  {done
                    ? t("Concluído", "Completed")
                    : !available
                      ? t("Bloqueado", "Locked")
                      : (s.progress[g.key] ?? 0) + " / " + g.total}
                </Txt>
                <Txt kind="title">{title}</Txt>
                {gameText["gameDesc_" + g.key] && <Txt>{gameText["gameDesc_" + g.key][lang]}</Txt>}
                {available &&
                  !done &&
                  (passport ? (
                    <LinkRow
                      label={t("Concluir um roteiro aprovado", "Complete an approved route")}
                      on={() => router.push("/plans")}
                    />
                  ) : g.verification === "quiz" || gameText["gameTitle_" + g.key] ? (
                    <Btn
                      label={t("Jogar", "Play")}
                      on={() => router.push({ pathname: "/challenge", params: { game: g.key } })}
                    />
                  ) : (
                    <LinkRow label={t("Desafio no site", "Challenge on the web")} path="/games" />
                  ))}
              </Box>
            );
          })}
        </Result>
      )}
      {tab === 1 && (
        <Result q={ach}>
          {ach.data &&
            G.BADGES.map((b) => {
              const x = G.badgeStatus(b, ach.data.badgeInput);
              return (
                <Box key={b.id}>
                  <Txt kind="title">{b.name[lang]}</Txt>
                  <Txt>{b.requirement[lang]}</Txt>
                  <Txt kind="tag">{G.progressText(x.have, x.need, lang)}</Txt>
                </Box>
              );
            })}
        </Result>
      )}
      {tab === 2 && (
        <Result q={rw} empty={!rw.data?.rewards.length && !rw.data?.redemptions.length}>
          {rw.data?.redemptions.map((x) => (
            <Box key={x.id}>
              <Txt kind="tag">{x.used_at ? t("Utilizado", "Used") : t("Vale", "Voucher")}</Txt>
              <Txt>{x.rewards?.title_pt}</Txt>
              <Txt style={{ fontFamily: "Mono" }}>{x.code}</Txt>
              {x.delivered_code && <Txt>{x.delivered_code}</Txt>}
            </Box>
          ))}
          {rw.data?.rewards.map((x) => {
            const title = (lang === "en" && x.title_en) || x.title_pt;
            return (
              <Box key={x.id}>
                <Txt kind="title">{title}</Txt>
                <Txt>{(lang === "en" && x.description_en) || x.description_pt}</Txt>
                <Txt kind="note">
                  {x.businesses?.name} · {x.valid_until} ·{" "}
                  {x.stock === null
                    ? t("Sem limite", "Unlimited")
                    : x.stock + t(" disponíveis", " available")}
                </Txt>
                <Btn
                  disabled={
                    busy || !points.data || x.cost_points > points.data.balance || x.stock === 0
                  }
                  label={t("Trocar ", "Redeem ") + x.cost_points + t(" pontos", " points")}
                  on={() =>
                    confirm(
                      title,
                      t("Gastar estes pontos?", "Spend these points?"),
                      () =>
                        run(async () => {
                          const key = (requests.current[x.id] ??= randomUUID());
                          const r = await G.redeemReward(x.id, key);
                          delete requests.current[x.id];
                          Alert.alert(title, r.deliveredCode ?? r.code);
                        }),
                      lang === "pt",
                      false,
                    )
                  }
                />
              </Box>
            );
          })}
        </Result>
      )}
      {tab === 3 && (
        <Result q={board} empty={!board.data?.length}>
          {board.data?.map((x) => (
            <Box key={x.rank + "-" + x.name}>
              <Txt>
                {x.rank}. {x.name} · {x.xp} XP
              </Txt>
            </Box>
          ))}
        </Result>
      )}
      {tab === 4 && (
        <Result q={points} empty={!points.data?.recent.length}>
          {points.data?.recent.map((x) => (
            <Box key={x.id}>
              <Txt>
                {REASON_LABELS[x.reason]?.[lang]} · {x.points}
              </Txt>
              <Txt kind="note">{x.createdAt.slice(0, 10)}</Txt>
            </Box>
          ))}
        </Result>
      )}
    </Page>
  );
}
