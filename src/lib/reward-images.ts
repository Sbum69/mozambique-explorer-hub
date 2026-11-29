import { supabase } from "@/integrations/supabase/client";

/**
 * Reward photos (0087): public bucket "reward-images", path <business_id>/<uuid>.<ext>, only the
 * business owner writes. The public URL goes to rewards.image_url (at most 500 characters).
 */
export const REWARD_IMAGES_BUCKET = "reward-images";
export const REWARD_IMAGE_MAX_BYTES = 3 * 1024 * 1024;
export const REWARD_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const REWARD_IMAGE_URL_MAX = 500;

export type RewardImageProblem = "type" | "size" | null;

export function checkRewardImage(file: { type: string; size: number }): RewardImageProblem {
  if (!(REWARD_IMAGE_TYPES as readonly string[]).includes(file.type)) return "type";
  if (file.size > REWARD_IMAGE_MAX_BYTES) return "size";
  return null;
}

export function rewardImagePath(businessId: string, mime: string, id: string): string {
  const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
  return `${businessId}/${id}.${ext}`;
}

/** The storage path inside the bucket, from a public URL of this bucket (else null). */
export function rewardImagePathFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${REWARD_IMAGES_BUCKET}/`;
  const i = url.indexOf(marker);
  if (i < 0) return null;
  const path = decodeURIComponent(url.slice(i + marker.length).split("?")[0]);
  return /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(path) ? path : null;
}

/** Uploads a checked photo and returns its public URL. */
export async function uploadRewardImage(businessId: string, file: File): Promise<string> {
  const problem = checkRewardImage(file);
  if (problem) throw new Error(`reward_image_${problem}`);
  const path = rewardImagePath(businessId, file.type, crypto.randomUUID());
  const { error } = await supabase.storage
    .from(REWARD_IMAGES_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error(error.message);
  const url = supabase.storage.from(REWARD_IMAGES_BUCKET).getPublicUrl(path).data.publicUrl;
  if (url.length > REWARD_IMAGE_URL_MAX) {
    await removeRewardImage(url);
    throw new Error("reward_image_url_too_long");
  }
  return url;
}

/** Best effort: a leftover file is harmless, so a failed removal never blocks the form. */
export async function removeRewardImage(url: string | null | undefined): Promise<void> {
  const path = rewardImagePathFromUrl(url);
  if (!path) return;
  try {
    await supabase.storage.from(REWARD_IMAGES_BUCKET).remove([path]);
  } catch {
    // ignored on purpose (see above)
  }
}
