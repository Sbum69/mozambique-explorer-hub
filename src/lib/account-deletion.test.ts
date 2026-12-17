import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  COMMUNITY_PHOTOS,
  PERSONAL_BUCKETS,
  listUserFiles,
  removeUserFiles,
  type StorageLike,
} from "./account-deletion";
import { COMMUNITY_PHOTOS_BUCKET } from "./community-experiences";
import { GAME_PROOFS_BUCKET } from "./games";
import { ROUTE_PROOFS_BUCKET } from "./routes";

const ME = "3f9b59b5-eae6-4957-96d6-9f81cccd1368";
const OTHER = "e81992e7-8bae-444a-a597-3063bd792ada";

/** In-memory buckets with the list/remove behaviour of Supabase Storage (one folder level). */
function fakeStorage(
  files: Record<string, string[]>,
  failing: Partial<Record<string, "list" | "remove">> = {},
) {
  const store = new Map(Object.entries(files).map(([b, paths]) => [b, new Set(paths)]));
  const removed: Record<string, string[]> = {};
  const storage: StorageLike = {
    from(bucket) {
      const paths = store.get(bucket) ?? new Set<string>();
      return {
        async list(prefix, { limit, offset }) {
          if (failing[bucket] === "list") return { data: null, error: { message: "boom" } };
          const names = new Map<string, string | null>();
          for (const p of [...paths].sort()) {
            if (!p.startsWith(`${prefix}/`)) continue;
            const rest = p.slice(prefix.length + 1);
            const [head, ...tail] = rest.split("/");
            names.set(head, tail.length ? null : `id-${p}`);
          }
          const entries = [...names].map(([name, id]) => ({ name, id }));
          return { data: entries.slice(offset, offset + limit), error: null };
        },
        async remove(batch) {
          if (failing[bucket] === "remove") return { data: null, error: { message: "boom" } };
          for (const p of batch) paths.delete(p);
          (removed[bucket] ??= []).push(...batch);
          return { data: batch, error: null };
        },
      };
    },
  };
  return { storage, store, removed };
}

describe("files removed with the account", () => {
  it("covers the buckets the upload code writes to, and only personal ones", () => {
    const settings = readFileSync("src/routes/settings.tsx", "utf8");
    expect(settings).toContain(`const AVATAR_BUCKET = "${PERSONAL_BUCKETS[0]}"`);
    expect(PERSONAL_BUCKETS).toEqual([
      "avatars",
      COMMUNITY_PHOTOS_BUCKET,
      ROUTE_PROOFS_BUCKET,
      GAME_PROOFS_BUCKET,
    ]);
    expect(COMMUNITY_PHOTOS).toBe(COMMUNITY_PHOTOS_BUCKET);
    // Business files stay with the suspended business.
    for (const kept of ["business-proofs", "content-photos", "reward-images"]) {
      expect(PERSONAL_BUCKETS).not.toContain(kept);
    }
  });

  it("lists only the person's folder, sub-folders included, across pages", async () => {
    const mine = Array.from({ length: 230 }, (_, i) => `${ME}/${String(i).padStart(3, "0")}.jpg`);
    const { storage } = fakeStorage({
      "route-proofs": [...mine, `${ME}/old/a.png`, `${OTHER}/x.jpg`, `${ME}-not-me/y.jpg`],
    });
    const files = await listUserFiles(storage, "route-proofs", ME);
    expect(files).toHaveLength(231);
    expect(files).toContain(`${ME}/old/a.png`);
    expect(files.every((p) => p.startsWith(`${ME}/`))).toBe(true);
  });

  it("refuses anything that is not a user id (no listing of a whole bucket)", async () => {
    const { storage } = fakeStorage({ avatars: [`${ME}/a.jpg`] });
    for (const bad of ["", "/", "..", `${ME}/..`, "*"]) {
      await expect(listUserFiles(storage, "avatars", bad)).rejects.toThrow("INVALID_USER_ID");
    }
  });

  it("removes the person's files from every personal bucket and leaves the rest", async () => {
    const { storage, store } = fakeStorage({
      avatars: [`${ME}/1.jpg`, `${OTHER}/1.jpg`],
      "community-photos": [`${ME}/c.jpg`],
      "route-proofs": [`${ME}/r1.jpg`, `${ME}/r2.jpg`],
      "game-proofs": [],
      "business-proofs": [`${ME}/biz/doc.pdf`],
    });
    const report = await removeUserFiles(storage, ME);
    expect(report.failed).toEqual([]);
    expect(report.removed).toEqual({
      avatars: [`${ME}/1.jpg`],
      "community-photos": [`${ME}/c.jpg`],
      "route-proofs": [`${ME}/r1.jpg`, `${ME}/r2.jpg`],
      "game-proofs": [],
    });
    expect([...store.get("avatars")!]).toEqual([`${OTHER}/1.jpg`]);
    expect([...store.get("business-proofs")!]).toEqual([`${ME}/biz/doc.pdf`]);
  });

  it("goes on with the other buckets when one fails, and reports it", async () => {
    const { storage, store } = fakeStorage(
      {
        avatars: [`${ME}/1.jpg`],
        "community-photos": [`${ME}/c.jpg`],
        "route-proofs": [`${ME}/r.jpg`],
      },
      { "community-photos": "remove", "route-proofs": "list" },
    );
    const report = await removeUserFiles(storage, ME);
    expect(report.failed).toEqual(["community-photos", "route-proofs"]);
    expect(report.removed.avatars).toEqual([`${ME}/1.jpg`]);
    expect(store.get("avatars")!.size).toBe(0);
  });

  it("runs the account rules before touching Storage", () => {
    const src = readFileSync("src/lib/account.functions.ts", "utf8");
    const handler = src.slice(src.indexOf("export const deleteMyAccount"));
    expect(handler.indexOf('rpc("delete_my_account"')).toBeGreaterThan(0);
    expect(handler.indexOf("removeUserFiles(")).toBeGreaterThan(
      handler.indexOf('rpc("delete_my_account"'),
    );
    expect(handler.indexOf("if (error)")).toBeLessThan(handler.indexOf("removeUserFiles("));
  });
});
