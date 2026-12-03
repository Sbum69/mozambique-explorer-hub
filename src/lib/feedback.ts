import { supabase } from "@/integrations/supabase/client";

/** Platform feedback (0089): 0–5 stars and a short justification, only with an account. */

export const FEEDBACK_MAX = 1000;
export const FEEDBACK_MIN = 3;

export interface PlatformFeedback {
  id: string;
  rating: number;
  comment: string;
  page: string | null;
  lang: "pt" | "en";
  createdAt: string;
}

/** Sends one feedback (the server allows 3 per person in 24 hours). */
export async function submitFeedback(input: {
  rating: number;
  comment: string;
  page: string;
  lang: "pt" | "en";
}): Promise<void> {
  const { error } = await supabase.rpc("submit_platform_feedback", {
    _rating: input.rating,
    _comment: input.comment,
    _page: input.page,
    _lang: input.lang,
  });
  if (error) throw new Error(error.message);
}

/** Admin list (RLS: only admins read everyone's feedback), newest first. */
export async function fetchAllFeedback(limit = 500): Promise<PlatformFeedback[]> {
  const { data, error } = await supabase
    .from("platform_feedback")
    .select("id, rating, comment, page, lang, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({
    id: r.id,
    rating: r.rating,
    comment: r.comment,
    page: r.page,
    lang: r.lang === "en" ? "en" : "pt",
    createdAt: r.created_at,
  }));
}

/** Count per star (0–5) and the average, for the admin summary. */
export function summariseFeedback(items: Pick<PlatformFeedback, "rating">[]) {
  const counts = [0, 0, 0, 0, 0, 0];
  for (const f of items) if (f.rating >= 0 && f.rating <= 5) counts[f.rating] += 1;
  const total = items.length;
  const average = total ? items.reduce((s, f) => s + f.rating, 0) / total : null;
  return { counts, total, average };
}

/** Server error codes → text for the person. */
export function feedbackErrorKey(
  message: string,
): "limit" | "comment" | "tooLong" | "rating" | "signIn" | "generic" {
  if (message.includes("FEEDBACK_LIMIT")) return "limit";
  if (message.includes("FEEDBACK_COMMENT_REQUIRED")) return "comment";
  if (message.includes("FEEDBACK_COMMENT_TOO_LONG")) return "tooLong";
  if (message.includes("FEEDBACK_INVALID_RATING")) return "rating";
  if (message.includes("NOT_AUTHENTICATED")) return "signIn";
  return "generic";
}
