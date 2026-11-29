/**
 * Rewards by province (Bloco F): uses businesses.province_id, no migration. Platform rewards
 * (no business) are valid anywhere and stay in every province's list.
 */
export const ALL_PROVINCES_FILTER = "all";

export interface RewardPlace {
  business_id: string | null;
  businesses: { province_id?: string | null; location?: unknown } | null;
}

export function rewardProvinceId(r: RewardPlace): string | null {
  return r.business_id ? (r.businesses?.province_id ?? null) : null;
}

export function filterRewardsByProvince<T extends RewardPlace>(
  rewards: T[],
  provinceId: string,
): T[] {
  if (provinceId === ALL_PROVINCES_FILTER) return rewards;
  return rewards.filter((r) => r.business_id === null || rewardProvinceId(r) === provinceId);
}

/** Address the business published (location.address); null when there is none. */
export function pickupAddress(location: unknown): string | null {
  if (!location || typeof location !== "object") return null;
  const a = (location as { address?: unknown }).address;
  return typeof a === "string" && a.trim() ? a.trim() : null;
}

/** The first province of the user's preferences that exists, else all provinces. */
export function defaultRewardProvince(
  preferred: string[],
  provinces: { id: string; code: string }[],
): string {
  for (const code of preferred) {
    const p = provinces.find((x) => x.code === code);
    if (p) return p.id;
  }
  return ALL_PROVINCES_FILTER;
}
