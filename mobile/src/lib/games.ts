import { supabase } from "@/integrations/supabase/client";
import type { PreciseLocation } from "@/lib/geo";
import { maputoToday } from "@/lib/maputo-date";

/**
 * Games ↔ achievements bridge. The database is the only authority:
 * steps/quiz answers go through RPCs, completions award XP via trigger,
 * badges are derived from server rows (never stored or set by the client).
 */
export const GAME_PROOFS_BUCKET = "game-proofs";
export const QUIZ_PASS_RATIO = 0.7;

export interface CatalogGame {
  key: string;
  category: string;
  xp: number;
  total: number;
  verification: "quiz" | "photo" | "record";
  unlockAfter: string | null;
  /** Province games (passports, province quizzes); null for the others. */
  provinceId: string | null;
}

export interface GameState {
  catalog: CatalogGame[];
  progress: Record<string, number>;
  completed: Record<string, string>; // key -> completed_at
  quizAttempts: {
    gameKey: string;
    correct: number;
    total: number;
    passed: boolean | null;
    finishedAt: string | null;
  }[];
  steps: { gameKey: string; stepRef: string; hasPhoto: boolean; createdAt: string }[];
}

async function viewer() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw Error("session");
  return data.user.id;
}
export async function fetchGameState(): Promise<GameState> {
  const uid = await viewer();
  const [cat, steps, comps, quiz] = await Promise.all([
    supabase
      .from("game_catalog")
      .select("key, category, xp, total, verification, unlock_after, province_id")
      .order("sort_order"),
    supabase
      .from("game_steps")
      .select("game_key, step_ref, proof_path, created_at")
      .eq("user_id", uid)
      .order("created_at", { ascending: false })
      .limit(1000),
    supabase.from("game_completions").select("game_key, completed_at").eq("user_id", uid),
    supabase
      .from("game_quiz_attempts")
      .select("game_key, correct_count, question_ids, passed, finished_at")
      .eq("user_id", uid)
      .order("started_at", { ascending: false })
      .limit(200),
  ]);
  for (const r of [cat, steps, comps, quiz]) if (r.error) throw new Error(r.error.message);
  const progress: Record<string, number> = {};
  for (const s of steps.data ?? []) progress[s.game_key] = (progress[s.game_key] ?? 0) + 1;
  const completed: Record<string, string> = {};
  for (const c of comps.data ?? []) completed[c.game_key] = c.completed_at;
  return {
    catalog: (cat.data ?? []).map((g) => ({
      key: g.key,
      category: g.category,
      xp: g.xp,
      total: g.total,
      verification: g.verification as CatalogGame["verification"],
      unlockAfter: g.unlock_after,
      provinceId: g.province_id,
    })),
    progress,
    completed,
    quizAttempts: (quiz.data ?? []).map((a) => ({
      gameKey: a.game_key,
      correct: a.correct_count,
      total: a.question_ids.length,
      passed: a.passed,
      finishedAt: a.finished_at,
    })),
    steps: (steps.data ?? []).map((s) => ({
      gameKey: s.game_key,
      stepRef: s.step_ref,
      hasPhoto: !!s.proof_path,
      createdAt: s.created_at,
    })),
  };
}

export async function uploadGameProof(userId: string, dataUrl: string): Promise<string> {
  const blob = await (await fetch(dataUrl)).blob();
  if (!blob.type.startsWith("image/")) throw new Error("invalid_type");
  if (blob.size > 8 * 1024 * 1024) throw new Error("too_large");
  const ext = blob.type.split("/")[1]?.replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from(GAME_PROOFS_BUCKET)
    .upload(path, blob, { contentType: blob.type, upsert: false });
  if (error) throw new Error(error.message);
  return path;
}

export interface StepResult {
  progress: number;
  total: number;
  completed: boolean;
  xp_awarded: number;
  /** Server location check for photo steps; null while game places have no reference coordinates. */
  location_verified: boolean | null;
}

/** The position (when allowed) only feeds the server's distance check; it is never stored. */
export async function submitGameStep(
  gameKey: string,
  stepRef: string | null,
  proofPath: string | null,
  details: Record<string, string>,
  location: PreciseLocation | null = null,
) {
  const { data, error } = await supabase.rpc("submit_game_step", {
    _game_key: gameKey,
    _step_ref: stepRef ?? "",
    _proof_path: proofPath ?? "",
    _details: details,
    _lat: location?.lat,
    _lng: location?.lng,
    _accuracy_m: location?.accuracy,
  });
  if (error) throw new Error(error.message);
  return data as unknown as StepResult;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
}
/** Questions come in the chosen language, shuffled on the server (option order included). */
export async function startQuiz(gameKey: string, lang: "pt" | "en" = "pt") {
  const { data, error } = await supabase.rpc("start_game_quiz", {
    _game_key: gameKey,
    _lang: lang,
  });
  if (error) throw new Error(error.message);
  return data as unknown as { attempt_id: string; questions: QuizQuestion[] };
}
export async function answerQuiz(attemptId: string, questionId: string, choice: number) {
  const { data, error } = await supabase.rpc("answer_game_quiz", {
    _attempt_id: attemptId,
    _question_id: questionId,
    _choice: choice,
  });
  if (error) throw new Error(error.message);
  return data as unknown as {
    correct: boolean;
    correct_index: number;
    explanation: string;
    /** Where the answer comes from (every active question has one). */
    source_url: string | null;
  };
}
export async function finishQuiz(attemptId: string) {
  const { data, error } = await supabase.rpc("finish_game_quiz", { _attempt_id: attemptId });
  if (error) throw new Error(error.message);
  return data as unknown as { correct: number; total: number; passed: boolean; xp_awarded: number };
}

// ---------- Province games (0066): awarded only by the server, from a fully proven route ----------
export const PASSPORT_PREFIX = "pp-";
export const GRAND_TOUR_KEY = "gv";

/** Mozambique's three regions, by province code. */
export const PROVINCE_REGIONS = {
  south: ["maputo-cidade", "maputo", "gaza", "inhambane"],
  centre: ["sofala", "manica", "tete", "zambezia"],
  north: ["nampula", "cabo-delgado", "niassa"],
} as const;
export const ALL_PROVINCES = [
  ...PROVINCE_REGIONS.south,
  ...PROVINCE_REGIONS.centre,
  ...PROVINCE_REGIONS.north,
];
export const passportKey = (provinceCode: string) => PASSPORT_PREFIX + provinceCode;

/**
 * After a curated route is finished with every photo approved: the server gives that province's
 * passport (or the Grande Viagem for 2+ provinces). Safe to call again: it never awards twice.
 */
export async function claimRouteGames(progressId: string) {
  const { data, error } = await supabase.rpc("claim_route_games", { _progress_id: progressId });
  if (error) throw new Error(error.message);
  return data as unknown as { game_key: string; awarded: string[] };
}

/** Asks the server for the route's game. Errors come back as user text; never awards twice. */
export async function claimPassport(progressId: string, pt: boolean) {
  try {
    const r = await claimRouteGames(progressId);
    return { ok: true as const, awarded: r.awarded.length > 0 };
  } catch (e) {
    return { ok: false as const, message: gameErrorText((e as Error).message, pt) };
  }
}

/** Same rule as finish_game_quiz: pass at 70%. */
export function quizPassed(correct: number, total: number) {
  return total > 0 && correct * 10 >= total * 7;
}

export function isUnlocked(g: CatalogGame, completed: Record<string, string>) {
  return !g.unlockAfter || !!completed[g.unlockAfter];
}

/** Translate server error codes into user-facing PT/EN text. */
export function gameErrorText(msg: string, pt: boolean): string {
  const map: Record<string, [string, string]> = {
    proof_required: ["É preciso uma foto de prova.", "A proof photo is required."],
    // Only when the server rule (0074, game_photo_location_required) is switched on.
    location_required: [
      "Esta prova precisa da tua localização (ativa o GPS e tenta de novo).",
      "This proof needs your location (turn on GPS and try again).",
    ],
    step_already_done: ["Este passo já foi registado.", "This step was already recorded."],
    already_completed: ["Este jogo já está concluído.", "This game is already completed."],
    game_locked: ["Este jogo ainda está bloqueado.", "This game is still locked."],
    already_answered: ["Pergunta já respondida.", "Question already answered."],
    insufficient_balance: ["Saldo de pontos insuficiente.", "Not enough points."],
    out_of_stock: ["Recompensa esgotada.", "Reward out of stock."],
    reward_unavailable: ["Recompensa indisponível.", "Reward unavailable."],
    reward_expired: ["Esta recompensa já expirou.", "This reward has expired."],
    route_not_proven: [
      "O passaporte fica disponível quando todas as fotografias do roteiro forem aprovadas.",
      "The passport unlocks once every photo of the itinerary is approved.",
    ],
    route_not_eligible: [
      "Só os roteiros oficiais publicados dão passaportes.",
      "Only published official itineraries give passports.",
    ],
    use_route_claim: [
      "Este jogo ganha-se ao concluir um roteiro oficial.",
      "This game is won by completing an official itinerary.",
    ],
    own_reward: [
      "Não podes resgatar uma recompensa do teu próprio negócio.",
      "You can't redeem a reward from your own business.",
    ],
  };
  const hit = Object.keys(map).find((k) => msg.includes(k));
  return hit
    ? map[hit][pt ? 0 : 1]
    : pt
      ? "Não foi possível guardar. Tenta novamente."
      : "Could not save. Please try again.";
}

// ---------- Badges (selos), derived from verified server data ----------
export interface BadgeInput {
  completed: Record<string, string>;
  passedQuizzes: number;
  photoSteps: number;
  bookingsCompleted: number;
  routesCompleted: number;
}
export interface BadgeDef {
  id: string;
  name: { pt: string; en: string };
  requirement: { pt: string; en: string };
  progress: (i: BadgeInput) => [number, number];
}
const done = (i: BadgeInput, ...keys: string[]) => keys.filter((k) => i.completed[k]).length;

export const BADGES: BadgeDef[] = [
  {
    id: "s1",
    name: { pt: "Explorador de Praias", en: "Beach Explorer" },
    requirement: { pt: "Concluir «Rota das Praias»", en: "Complete “Beach Route”" },
    progress: (i) => [done(i, "g3"), 1],
  },
  {
    id: "s2",
    name: { pt: "Amigo da Comunidade", en: "Community Friend" },
    requirement: { pt: "3 atividades reservadas concluídas", en: "3 completed booked activities" },
    progress: (i) => [i.bookingsCompleted, 3],
  },
  {
    id: "s3",
    name: { pt: "Historiador", en: "Historian" },
    requirement: { pt: "5 quizzes aprovados", en: "5 passed quizzes" },
    progress: (i) => [i.passedQuizzes, 5],
  },
  {
    id: "s4",
    name: { pt: "Rovuma GO Master", en: "Rovuma GO Master" },
    requirement: {
      pt: "1 roteiro concluído com todas as provas",
      en: "1 route completed with every proof",
    },
    progress: (i) => [i.routesCompleted, 1],
  },
  {
    id: "s5",
    name: { pt: "Fotógrafo Cultural", en: "Cultural Photographer" },
    requirement: { pt: "10 fotos de prova em jogos", en: "10 game proof photos" },
    progress: (i) => [i.photoSteps, 10],
  },
  {
    id: "s6",
    name: { pt: "Caçador de Tesouros", en: "Treasure Hunter" },
    requirement: { pt: "Concluir uma caça ao tesouro", en: "Complete a treasure hunt" },
    progress: (i) => [Math.min(1, done(i, "g1", "g2", "g3", "g4")), 1],
  },
  {
    id: "s7",
    name: { pt: "Contador de Histórias", en: "Storyteller" },
    requirement: {
      pt: "Concluir «Retrato de Artesão» e «Mercado Vivo»",
      en: "Complete “Artisan Portrait” and “Living Market”",
    },
    progress: (i) => [done(i, "g8", "g10"), 2],
  },
  {
    id: "s8",
    name: { pt: "Madrugador", en: "Early Bird" },
    requirement: { pt: "Concluir «Do Nascer ao Pôr-do-Sol»", en: "Complete “Sunrise to Sunset”" },
    progress: (i) => [done(i, "g17"), 1],
  },
  {
    id: "s9",
    name: { pt: "Sul Completo", en: "South Complete" },
    requirement: {
      pt: "Passaportes de Maputo Cidade, Maputo, Gaza e Inhambane",
      en: "Passports of Maputo City, Maputo, Gaza and Inhambane",
    },
    progress: (i) => [done(i, ...PROVINCE_REGIONS.south.map(passportKey)), 4],
  },
  {
    id: "s10",
    name: { pt: "Centro Completo", en: "Centre Complete" },
    requirement: {
      pt: "Passaportes de Sofala, Manica, Tete e Zambézia",
      en: "Passports of Sofala, Manica, Tete and Zambézia",
    },
    progress: (i) => [done(i, ...PROVINCE_REGIONS.centre.map(passportKey)), 4],
  },
  {
    id: "s11",
    name: { pt: "Norte Completo", en: "North Complete" },
    requirement: {
      pt: "Passaportes de Nampula, Cabo Delgado e Niassa",
      en: "Passports of Nampula, Cabo Delgado and Niassa",
    },
    progress: (i) => [done(i, ...PROVINCE_REGIONS.north.map(passportKey)), 3],
  },
  {
    id: "s12",
    name: { pt: "11 Províncias", en: "11 Provinces" },
    requirement: {
      pt: "O passaporte das 11 províncias",
      en: "The passport of all 11 provinces",
    },
    progress: (i) => [done(i, ...ALL_PROVINCES.map(passportKey)), 11],
  },
];

export function badgeStatus(b: BadgeDef, i: BadgeInput) {
  const [have, need] = b.progress(i);
  return { have: Math.min(have, need), need, earned: have >= need };
}

/** "2 de 5" / "2 of 5", or "Desbloqueado" / "Unlocked". */
export function progressText(have: number, need: number, lang: "pt" | "en"): string {
  if (have >= need) return lang === "pt" ? "Desbloqueado" : "Unlocked";
  return lang === "pt" ? `${have} de ${need}` : `${have} of ${need}`;
}

/** Badges the user really earned (from server rows), in BADGES order. */
export function earnedBadges(i: BadgeInput): BadgeDef[] {
  return BADGES.filter((b) => badgeStatus(b, i).earned);
}

/**
 * How to unlock a locked game: the game it waits for (unlock_after) and that game's real progress.
 * null when the game is not locked.
 */
export function unlockRequirement(
  g: CatalogGame,
  state: Pick<GameState, "catalog" | "completed" | "progress">,
): { after: string; have: number; need: number } | null {
  if (isUnlocked(g, state.completed) || !g.unlockAfter) return null;
  const prev = state.catalog.find((c) => c.key === g.unlockAfter);
  const need = prev?.total ?? 1;
  return { after: g.unlockAfter, have: Math.min(need, state.progress[g.unlockAfter] ?? 0), need };
}

/** "Conclui «X» primeiro (2 de 5)" / "Complete “X” first (2 of 5)". */
export function unlockText(
  req: { have: number; need: number },
  title: string,
  lang: "pt" | "en",
): string {
  const p = progressText(req.have, req.need, lang);
  return lang === "pt" ? `Conclui «${title}» primeiro (${p})` : `Complete “${title}” first (${p})`;
}

export interface ProvinceGames {
  /** Province code, or null for games valid anywhere in the country. */
  province: string | null;
  games: { game: CatalogGame; status: "completed" | "in_progress" | "available" | "locked" }[];
}

/**
 * game_catalog grouped by its real province_id (provinces given in display order). Games with no
 * province go in one "nationwide" group at the end. Provinces without games are left out.
 */
export function gamesByProvince(
  state: Pick<GameState, "catalog" | "completed" | "progress">,
  provinces: { id: string; code: string }[],
): ProvinceGames[] {
  const status = (g: CatalogGame): ProvinceGames["games"][number]["status"] =>
    state.completed[g.key]
      ? "completed"
      : !isUnlocked(g, state.completed)
        ? "locked"
        : (state.progress[g.key] ?? 0) > 0
          ? "in_progress"
          : "available";
  const groups: ProvinceGames[] = provinces
    .map((p) => ({
      province: p.code,
      games: state.catalog
        .filter((g) => g.provinceId === p.id)
        .map((game) => ({ game, status: status(game) })),
    }))
    .filter((g) => g.games.length > 0);
  const known = new Set(provinces.map((p) => p.id));
  const national = state.catalog.filter((g) => !g.provinceId || !known.has(g.provinceId));
  if (national.length)
    groups.push({
      province: null,
      games: national.map((game) => ({ game, status: status(game) })),
    });
  return groups;
}

// ---------- Leaderboard & rewards ----------
export async function fetchLeaderboard(limit = 20) {
  const { data, error } = await supabase.rpc("points_leaderboard", { _limit: limit });
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({ rank: r.rank, name: r.display_name, xp: r.xp, isMe: r.is_me }));
}

export async function fetchRewards() {
  const uid = await viewer();
  const [rw, rd] = await Promise.all([
    supabase
      .from("rewards")
      .select(
        "id, title_pt, title_en, description_pt, description_en, cost_points, stock, active, valid_until, image_url, kind, business_id, businesses(name, status, province_id, location)",
      )
      .eq("active", true)
      .order("cost_points"),
    supabase
      .from("reward_redemptions")
      .select(
        "id, reward_id, cost_points, code, delivered_code, created_at, used_at, rewards(title_pt, title_en, valid_until)",
      )
      .order("created_at", { ascending: false })
      .eq("user_id", uid)
      .limit(100),
  ]);
  if (rw.error) throw new Error(rw.error.message);
  if (rd.error) throw new Error(rd.error.message);
  // Only rewards a tourist can actually redeem: in date and from an approved business (or the platform).
  const today = maputoToday();
  const rewards = (rw.data ?? []).filter((r) => {
    const biz = r.businesses as { name: string; status: string } | null;
    return (
      (r.valid_until === null || r.valid_until >= today) &&
      (r.business_id === null || biz?.status === "approved")
    );
  });
  return { rewards, redemptions: rd.data ?? [] };
}

/** What redeem_reward (0087) answers: the EK-… voucher and, with a code pool, the business code. */
export interface Redemption {
  redemptionId: string;
  code: string;
  /** Code from the business pool; null when the reward has no codes. */
  deliveredCode: string | null;
  /** Same request_id sent again: the same redemption (and the same delivered code) comes back. */
  duplicate: boolean;
}

export function parseRedemption(data: unknown): Redemption {
  const d = (data ?? {}) as Record<string, unknown>;
  if (typeof d.redemption_id !== "string" || typeof d.code !== "string")
    throw new Error("redeem_invalid_response");
  return {
    redemptionId: d.redemption_id,
    code: d.code,
    deliveredCode:
      typeof d.delivered_code === "string" && d.delivered_code ? d.delivered_code : null,
    duplicate: d.duplicate === true,
  };
}

export async function redeemReward(rewardId: string, requestId: string) {
  const { data, error } = await supabase.rpc("redeem_reward", {
    _reward_id: rewardId,
    _request_id: requestId,
  });
  if (error) throw new Error(error.message);
  return parseRedemption(data);
}

/** Inputs for badge criteria, all read from server rows the user owns. */
export async function fetchBadgeInput(state: GameState): Promise<BadgeInput> {
  const { data, error } = await supabase
    .from("points_ledger")
    .select("reason, kind")
    .eq("user_id", await viewer())
    .in("reason", ["booking_completed", "route_completed"])
    .limit(1000);
  if (error) throw new Error(error.message);
  const net = (reason: string) =>
    (data ?? []).reduce(
      (n, r) =>
        r.reason !== reason ? n : r.kind === "award" ? n + 1 : r.kind === "reversal" ? n - 1 : n,
      0,
    );
  return {
    completed: state.completed,
    passedQuizzes: state.quizAttempts.filter((a) => a.passed).length,
    photoSteps: state.steps.filter((s) => s.hasPhoto).length,
    bookingsCompleted: Math.max(0, net("booking_completed")),
    routesCompleted: Math.max(0, net("route_completed")),
  };
}

export async function fetchAchievements() {
  const state = await fetchGameState();
  const badgeInput = await fetchBadgeInput(state);
  return { state, badgeInput };
}
