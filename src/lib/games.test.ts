import { describe, expect, it } from "vitest";
import {
  ALL_PROVINCES,
  BADGES,
  PROVINCE_REGIONS,
  badgeStatus,
  gameErrorText,
  isUnlocked,
  passportKey,
  quizPassed,
  progressText,
  unlockRequirement,
  unlockText,
  earnedBadges,
  gamesByProvince,
  type BadgeInput,
} from "./games";

const empty: BadgeInput = {
  completed: {},
  passedQuizzes: 0,
  photoSteps: 0,
  bookingsCompleted: 0,
  routesCompleted: 0,
};
const badge = (id: string) => BADGES.find((b) => b.id === id)!;

describe("games rules", () => {
  it("quiz passes at 5 of 7 (70%) and fails at 4 of 7", () => {
    expect(quizPassed(5, 7)).toBe(true);
    expect(quizPassed(4, 7)).toBe(false);
  });
  it("locked game unlocks only after its prerequisite is completed", () => {
    const g = {
      key: "g4",
      category: "tesouro",
      xp: 250,
      total: 4,
      verification: "photo" as const,
      unlockAfter: "g3",
      provinceId: null,
    };
    expect(isUnlocked(g, {})).toBe(false);
    expect(isUnlocked(g, { g3: "2026-01-01" })).toBe(true);
  });
  it("no badge is earned with no verified activity", () => {
    expect(BADGES.some((b) => badgeStatus(b, empty).earned)).toBe(false);
  });
  it("Historian needs 5 passed quizzes", () => {
    expect(badgeStatus(badge("s3"), { ...empty, passedQuizzes: 4 }).earned).toBe(false);
    expect(badgeStatus(badge("s3"), { ...empty, passedQuizzes: 5 }).earned).toBe(true);
  });
  it("Community Friend needs 3 completed bookings", () => {
    expect(badgeStatus(badge("s2"), { ...empty, bookingsCompleted: 3 }).earned).toBe(true);
  });
  it("region badges need every passport of the region, and only passports", () => {
    const south = Object.fromEntries(
      PROVINCE_REGIONS.south.map((p) => [passportKey(p), "2026-11-12"]),
    );
    expect(badgeStatus(badge("s9"), { ...empty, completed: south }).earned).toBe(true);
    const { [passportKey("gaza")]: _gaza, ...missingGaza } = south;
    void _gaza;
    expect(badgeStatus(badge("s9"), { ...empty, completed: missingGaza }).earned).toBe(false);
    expect(badgeStatus(badge("s10"), { ...empty, completed: south }).earned).toBe(false);
    expect(badgeStatus(badge("s9"), { ...empty, completed: { gv: "2026-11-12" } }).have).toBe(0);
  });
  it("the 11 provinces are the three regions, with no repeats", () => {
    expect(ALL_PROVINCES).toHaveLength(11);
    expect(new Set(ALL_PROVINCES).size).toBe(11);
    const all = Object.fromEntries(ALL_PROVINCES.map((p) => [passportKey(p), "2026-11-12"]));
    expect(badgeStatus(badge("s12"), { ...empty, completed: all }).earned).toBe(true);
  });
});

describe("gameErrorText", () => {
  it("translates the location rule of photo proofs (0074) in PT and EN", () => {
    expect(gameErrorText("location_required", true)).toMatch(/localização/);
    expect(gameErrorText("location_required", false)).toMatch(/location/);
  });
});

describe("unlock hints, progress text and games by province (Bloco D)", () => {
  const cat = (key: string, o: Partial<import("./games").CatalogGame> = {}) => ({
    key,
    category: "tesouro",
    xp: 100,
    total: 5,
    verification: "photo" as const,
    unlockAfter: null,
    provinceId: null,
    ...o,
  });
  const catalog = [
    cat("g3", { total: 3 }),
    cat("g4", { unlockAfter: "g3" }),
    cat("pp-gaza", { provinceId: "p-gaza", total: 1 }),
    cat("pp-tete", { provinceId: "p-tete", total: 1 }),
  ];

  it("progress text in PT and EN", () => {
    expect(progressText(2, 5, "pt")).toBe("2 de 5");
    expect(progressText(2, 5, "en")).toBe("2 of 5");
    expect(progressText(5, 5, "pt")).toBe("Desbloqueado");
  });

  it("a locked game says which game to finish and that game's real progress", () => {
    const state = { catalog, completed: {}, progress: { g3: 2 } };
    const req = unlockRequirement(catalog[1], state);
    expect(req).toEqual({ after: "g3", have: 2, need: 3 });
    expect(unlockText(req!, "Rota das Praias", "pt")).toBe(
      "Conclui «Rota das Praias» primeiro (2 de 3)",
    );
    expect(unlockText(req!, "Beach Route", "en")).toBe("Complete “Beach Route” first (2 of 3)");
    expect(unlockRequirement(catalog[1], { ...state, completed: { g3: "2026-01-01" } })).toBeNull();
    expect(unlockRequirement(catalog[0], state)).toBeNull();
  });

  it("earned badges come only from real inputs (none when empty)", () => {
    expect(earnedBadges(empty)).toEqual([]);
    expect(earnedBadges({ ...empty, passedQuizzes: 5 }).map((b) => b.id)).toEqual(["s3"]);
  });

  it("groups games by their real province and keeps the others as nationwide", () => {
    const provinces = [
      { id: "p-maputo", code: "maputo" },
      { id: "p-gaza", code: "gaza" },
      { id: "p-tete", code: "tete" },
    ];
    const groups = gamesByProvince(
      { catalog, completed: { "pp-gaza": "2026-01-01" }, progress: {} },
      provinces,
    );
    expect(groups.map((g) => g.province)).toEqual(["gaza", "tete", null]);
    expect(groups[0].games[0].status).toBe("completed");
    expect(groups[1].games[0].status).toBe("available");
    expect(groups[2].games.map((g) => [g.game.key, g.status])).toEqual([
      ["g3", "available"],
      ["g4", "locked"],
    ]);
  });
});
