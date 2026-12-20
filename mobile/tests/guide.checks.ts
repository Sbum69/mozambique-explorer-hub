import { TOPICS, CATEGORIES } from "@/lib/guide";
import { roleLandingTarget } from "@/navigation/landing";
test("guides are bilingual with unique topic keys", () => {
  expect(TOPICS).toHaveLength(6);
  for (const rows of [TOPICS, CATEGORIES]) {
    expect(new Set(rows.map((x) => x.id)).size).toBe(rows.length);
    for (const item of rows) {
      expect(item.title.pt).toBeTruthy();
      expect(item.title.en).toBeTruthy();
    }
  }
});
test.each([
  ["business", null, "/manage"],
  ["admin", "a", "/manage"],
  ["tourist", null, "/preferences"],
  ["tourist", "a", "/me"],
] as const)("role landing for %s with province %s", (role, province, path) => {
  expect(roleLandingTarget({ role, profile: { province } })).toBe(path);
});
