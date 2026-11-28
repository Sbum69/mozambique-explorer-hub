import { describe, expect, it } from "vitest";

import {
  ALL_PROVINCES_FILTER,
  defaultRewardProvince,
  filterRewardsByProvince,
  pickupAddress,
  rewardProvinceId,
} from "./reward-province";

const r = (id: string, business_id: string | null, province_id: string | null = null) => ({
  id,
  business_id,
  businesses: business_id ? { province_id, location: { address: `Rua ${id}` } } : null,
});
const rewards = [r("a", "b1", "p-gaza"), r("b", "b2", "p-tete"), r("c", null)];

describe("rewards by province", () => {
  it("keeps the business province and the platform rewards in every province", () => {
    expect(filterRewardsByProvince(rewards, "p-gaza").map((x) => x.id)).toEqual(["a", "c"]);
    expect(filterRewardsByProvince(rewards, "p-niassa").map((x) => x.id)).toEqual(["c"]);
    expect(filterRewardsByProvince(rewards, ALL_PROVINCES_FILTER)).toHaveLength(3);
    expect(rewardProvinceId(rewards[2])).toBeNull();
  });

  it("defaults to the first preferred province that exists, else all", () => {
    const provinces = [
      { id: "p-gaza", code: "gaza" },
      { id: "p-tete", code: "tete" },
    ];
    expect(defaultRewardProvince(["niassa", "tete"], provinces)).toBe("p-tete");
    expect(defaultRewardProvince([], provinces)).toBe(ALL_PROVINCES_FILTER);
  });

  it("shows the pickup address only when the business published one", () => {
    expect(pickupAddress({ address: "  Av. Marginal 10 " })).toBe("Av. Marginal 10");
    expect(pickupAddress({ address: "" })).toBeNull();
    expect(pickupAddress(null)).toBeNull();
    expect(pickupAddress("texto")).toBeNull();
  });
});
