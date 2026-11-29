import { supabase } from "@/integrations/supabase/client";
import { REWARD_CODES_TXT } from "@/lib/texts/reward-codes";

/**
 * Voucher/discount code pool per reward (0087 reward_codes). RLS: only the owner of the reward's
 * business reads, adds and deletes, and only free codes (redemption_id null) can be deleted.
 * The DB normalises to upper(btrim(code)), checks 3–64 characters, one code per reward
 * (UNIQUE reward_id, code) and at most 1000 codes per reward (TOO_MANY_CODES).
 */
export const MAX_CODES_PER_REWARD = 1000;
export const CODE_MIN = 3;
export const CODE_MAX = 64;

export interface ParsedCodes {
  /** Normalised, unique, valid codes not already in the reward, in input order. */
  codes: string[];
  /** Repeated inside the input. */
  duplicates: number;
  /** Already in the reward. */
  existing: number;
  /** Outside 3–64 characters after trimming. */
  invalid: string[];
}

/** Header cells a spreadsheet export may carry on its first line. */
const HEADERS = new Set(["CODE", "CODES", "CODIGO", "CÓDIGO", "CODIGOS", "CÓDIGOS", "VOUCHER"]);

/**
 * Text from the textarea or a .csv/.txt file → codes ready to insert. One code per line; in a CSV
 * only the first column counts (split on , ; or tab, surrounding quotes removed). Trim, uppercase,
 * drop empty lines and a header on the first line, keep 3–64 characters, remove repeats and the
 * codes the reward already has.
 */
export function parseRewardCodes(text: string, existing: Iterable<string> = []): ParsedCodes {
  const have = new Set([...existing].map((c) => c.trim().toUpperCase()));
  const seen = new Set<string>();
  const out: ParsedCodes = { codes: [], duplicates: 0, existing: 0, invalid: [] };
  const lines = text.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/);
  lines.forEach((line, i) => {
    const cell = line.split(/[,;\t]/)[0] ?? "";
    const code = cell
      .trim()
      .replace(/^"(.*)"$/, "$1")
      .trim()
      .toUpperCase();
    if (!code) return;
    if (i === 0 && HEADERS.has(code)) return;
    if (code.length < CODE_MIN || code.length > CODE_MAX) {
      out.invalid.push(code);
      return;
    }
    if (seen.has(code)) {
      out.duplicates++;
      return;
    }
    seen.add(code);
    if (have.has(code)) {
      out.existing++;
      return;
    }
    out.codes.push(code);
  });
  return out;
}

/** How many more codes fit in a reward that already has `current`. */
export function codesRoom(current: number): number {
  return Math.max(0, MAX_CODES_PER_REWARD - current);
}

export interface RewardCode {
  id: string;
  code: string;
  assigned: boolean;
  assignedAt: string | null;
}

export function countCodes(codes: Pick<RewardCode, "assigned">[]) {
  const assigned = codes.filter((c) => c.assigned).length;
  return { free: codes.length - assigned, assigned };
}

export async function fetchRewardCodes(rewardId: string): Promise<RewardCode[]> {
  const { data, error } = await supabase
    .from("reward_codes")
    .select("id, code, redemption_id, assigned_at")
    .eq("reward_id", rewardId)
    .order("created_at", { ascending: true })
    .limit(MAX_CODES_PER_REWARD);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({
    id: r.id,
    code: r.code,
    assigned: r.redemption_id !== null,
    assignedAt: r.assigned_at,
  }));
}

export async function addRewardCodes(rewardId: string, codes: string[]): Promise<number> {
  if (!codes.length) return 0;
  const { data, error } = await supabase
    .from("reward_codes")
    .insert(codes.map((code) => ({ reward_id: rewardId, code })))
    .select("id");
  if (error) throw new Error(error.code === "23505" ? "duplicate_code" : error.message);
  return data?.length ?? 0;
}

/** Deletes one free code; RLS refuses assigned ones (0 rows → CODE_NOT_FREE). */
export async function deleteRewardCode(id: string): Promise<void> {
  const { data, error } = await supabase
    .from("reward_codes")
    .delete()
    .eq("id", id)
    .is("redemption_id", null)
    .select("id");
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error("CODE_NOT_FREE");
}

/** Server messages from the code pool → clear PT/EN text (never the raw code). */
export function rewardCodesErrorText(message: string, lang: "pt" | "en"): string {
  const e = REWARD_CODES_TXT[lang].errors;
  const m = message.toLowerCase();
  if (m.includes("too_many_codes")) return e.TOO_MANY_CODES;
  if (m.includes("duplicate_code") || m.includes("duplicate key")) return e.duplicate;
  if (m.includes("code_not_free")) return e.notFree;
  if (m.includes("row-level security") || m.includes("permission denied")) return e.notApproved;
  if (/could not find the table|does not exist/.test(m)) return e.unavailable;
  return e.generic;
}
