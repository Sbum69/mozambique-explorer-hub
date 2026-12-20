import { chunked, type Vault } from "@/auth/vault";
import {
  origin,
  publicKey,
  validBooking,
  registration,
  escapeHtml,
  nextDay,
  safePhoto,
} from "@/utils/guards";
import { intent } from "@/navigation/intent";
import { bookingHasStarted, bookingMetrics } from "@/lib/business-dashboard";
import { maputoToday } from "@/lib/maputo-date";
import { readAll } from "@/lib/read-all";
import { atlasPoint } from "@/lib/atlas";
import { hasValidCoords, directionsUrls } from "@/lib/visits";
import { needsCode, normaliseCode } from "@/lib/mfa";
import { personalizeRoutes, type ItineraryRoute } from "@/lib/routes";
import { parseRedemption } from "@/lib/games";
import { locateDevice } from "@/lib/native";
import * as Location from "expo-location";
jest.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
jest.mock("expo-location", () => ({
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  Accuracy: { High: 1 },
}));
function memory() {
  const data = new Map<string, string>();
  const store: Vault = {
    getItem: async (k) => data.get(k) ?? null,
    setItem: async (k, v) => {
      data.set(k, v);
    },
    removeItem: async (k) => {
      data.delete(k);
    },
  };
  return { data, store };
}
test("long sessions restore after restart and leave no readable chunks after logout", async () => {
  const { data, store } = memory();
  const tokens = "🧭".repeat(2500);
  await chunked(store).setItem("user", tokens);
  expect(Math.max(...Array.from(data.values(), (s) => s.length))).toBeLessThan(1024);
  expect(await chunked(store).getItem("user")).toBe(tokens);
  await chunked(store).removeItem("user");
  expect(data.size).toBe(0);
});
test("an interrupted rotation preserves the previous session", async () => {
  const { store } = memory();
  const vault = chunked(store);
  await vault.setItem("id", "old");
  const save = store.setItem;
  store.setItem = async (k, v) => {
    if (k.endsWith(".b1")) throw Error();
    await save(k, v);
  };
  await expect(vault.setItem("id", "x".repeat(1200))).rejects.toThrow();
  expect(await vault.getItem("id")).toBe("old");
});
test("corrupt session never restores partial credentials", async () => {
  const { data, store } = memory();
  data.set("id", "a:2");
  await expect(chunked(store).getItem("id")).rejects.toThrow();
});
test("a damaged session marker can be cleared before a fresh login", async () => {
  const { data, store } = memory();
  const vault = chunked(store);
  data.set("id", "damaged");
  data.set("id.a0", "previous");
  data.set("id.b98", "partial");
  await expect(vault.getItem("id")).rejects.toThrow();
  await vault.removeItem("id");
  expect(data.size).toBe(0);
  expect(await vault.getItem("id")).toBeNull();
  await vault.setItem("id", "new");
  expect(await vault.getItem("id")).toBe("new");
});
test.each([
  "http://example.org",
  "https://user@example.org",
  "https://example.org/path",
  "javascript:alert(1)",
  "",
])("rejects unsafe origin %s", (s) => expect(origin(s)).toBeNull());
test("accepts a bare HTTPS origin and rejects secret keys", () => {
  expect(origin("https://example.org/")).toBe("https://example.org");
  expect(publicKey("sb_secret_private")).toBe(false);
  expect(publicKey("sb_publishable_1234567890abcdefghijkl")).toBe(true);
});
test("no arbitrary remote images", () => {
  expect(
    safePhoto("https://other.invalid/storage/v1/object/sign/x", "https://example.org"),
  ).toBeUndefined();
  expect(safePhoto(4, null)).toBe(4);
});
test.each([
  "//other.host",
  "/item?kind=route",
  "https://other.invalid",
  "rovumago://auth/callback?token=secret",
  "/route/%2e%2e",
  "/admin",
  "/place/../../me",
])("reject external and sensitive intents %s", (s) => expect(intent(s)).toBe("/"));
test("safe links stay within native screens", () => {
  expect(intent("rovumago://place/maputo")).toBe("/item?kind=place&id=maputo");
  expect(intent("/me")).toBe("/me");
});
test("age and agreement are independent and mandatory", () => {
  for (const [a, b] of [
    [false, false],
    [false, true],
    [true, false],
    [true, true],
  ])
    expect(registration("Traveller", "visitor", "abcdefgh", a, b)).toBe(a && b);
});
test("booking capacity and contact validation", () => {
  const ok = (n: string) => validBooking("Test", "+2581234567", n, 3);
  expect(ok("3")).toBe(true);
  for (const n of ["0", "4", "1.5", "-1", ""]) expect(ok(n)).toBe(false);
});
test("local midnight and booking completion in Mozambique", () => {
  const now = new Date("2026-03-01T22:00:00Z");
  expect(maputoToday(now)).toBe("2026-03-02");
  expect(nextDay("2028-02-28", 1)).toBe("2028-02-29");
  expect(bookingHasStarted("2026-03-02", "00:01", +now)).toBe(false);
  expect(
    bookingMetrics([{ date: "2026-03-02", time: "00:05", status: "confirmed" }], +now).upcoming,
  ).toBe(1);
});
test("zero coordinates get no directions", () => {
  expect(hasValidCoords([0, 0])).toBe(false);
  expect(directionsUrls([-25, 32]).google).toContain("-25,32");
  expect(atlasPoint(0, 0)).toBeNull();
});
test("denied permission does not read position", async () => {
  jest
    .mocked(Location.requestForegroundPermissionsAsync)
    .mockResolvedValue({ granted: false } as Location.LocationPermissionResponse);
  expect(await locateDevice()).toEqual({ ok: false });
  expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
});
test("MFA challenge only on verified factor and lower assurance", () => {
  expect(needsCode({ current: "aal1", next: "aal2" })).toBe(true);
  expect(needsCode({ current: "aal2", next: "aal2" })).toBe(false);
  expect(normaliseCode("12 3456")).toBe("123456");
  expect(normaliseCode("12AB")).toBeNull();
});
test("no voucher displayed on invalid response", () => {
  expect(() => parseRedemption({ code: "x" })).toThrow();
});
test("route filters exclude private and unapproved entries", () => {
  const route = {
    isPublic: true,
    status: "active",
    reviewStatus: "approved",
    provinces: [{ code: "a" }],
    interests: ["culture"],
    durationDays: 3,
    title: "A",
  } as ItineraryRoute;
  const groups = personalizeRoutes(
    [
      route,
      { ...route, isPublic: false },
      { ...route, reviewStatus: "pending" },
      { ...route, provinces: [] },
    ],
    { provinces: ["a"], interests: ["culture"], durationDays: 3 },
  );
  expect(groups.exact).toEqual([route]);
  expect(groups.otherRegions).toHaveLength(1);
});
test("PDF user text cannot inject markup", () =>
  expect(escapeHtml('<img src="x">')).not.toContain("<"));
test("pagination never returns partial data as success", async () => {
  const result = await readAll(async (offset) =>
    offset === 0
      ? { data: Array(500).fill(1), error: null }
      : { data: null, error: { message: "failure" } },
  );
  expect(result.error).toBeTruthy();
});
