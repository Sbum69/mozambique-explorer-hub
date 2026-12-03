import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { parseRedemption } from "./games";
import {
  MAX_CODES_PER_REWARD,
  codesRoom,
  countCodes,
  parseRewardCodes,
  rewardCodesErrorText,
} from "./reward-codes";
import { checkRewardImage, rewardImagePath, rewardImagePathFromUrl } from "./reward-images";
import { rewardSchema, voucherResultText, type VoucherCheck } from "./rewards";
import { REWARD_CODES_TXT } from "./texts/reward-codes";
import { REWARD_TERMS_TXT } from "./texts/reward-terms";

const BIZ = "3f1c2a9e-7b4d-4e8a-9c21-5d6e7f8a9b0c";
const FILE = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";

describe("reward codes: parsing the textarea or a .csv/.txt", () => {
  it("trims, uppercases, drops empty lines and removes repeats", () => {
    const p = parseRewardCodes("  abc123 \n\nABC123\nxyz-9\n abc123");
    expect(p.codes).toEqual(["ABC123", "XYZ-9"]);
    expect(p.duplicates).toBe(2);
    expect(p.invalid).toEqual([]);
  });

  it("keeps only 3 to 64 characters", () => {
    const long = "A".repeat(65);
    const p = parseRewardCodes(`ab\nabc\n${"b".repeat(64)}\n${long}`);
    expect(p.codes).toEqual(["ABC", "B".repeat(64)]);
    expect(p.invalid).toEqual(["AB", long]);
  });

  it("CSV: first column only, quotes removed, header and BOM skipped, CRLF lines", () => {
    const p = parseRewardCodes('\uFEFFcode,valor\r\n"desc10",10\r\nDESC20;20\r\nvip\t1');
    expect(p.codes).toEqual(["DESC10", "DESC20", "VIP"]);
  });

  it("skips codes the reward already has (any case)", () => {
    const p = parseRewardCodes("old1\nnew1", ["OLD1"]);
    expect(p.codes).toEqual(["NEW1"]);
    expect(p.existing).toBe(1);
  });

  it("room and counts follow the 1000-code limit", () => {
    expect(MAX_CODES_PER_REWARD).toBe(1000);
    expect(codesRoom(990)).toBe(10);
    expect(codesRoom(1200)).toBe(0);
    expect(countCodes([{ assigned: true }, { assigned: false }, { assigned: false }])).toEqual({
      free: 2,
      assigned: 1,
    });
  });

  it("TOO_MANY_CODES and the other server errors become clear PT/EN text", () => {
    for (const lang of ["pt", "en"] as const) {
      const e = REWARD_CODES_TXT[lang].errors;
      expect(rewardCodesErrorText("TOO_MANY_CODES", lang)).toBe(e.TOO_MANY_CODES);
      expect(rewardCodesErrorText("duplicate_code", lang)).toBe(e.duplicate);
      expect(rewardCodesErrorText("CODE_NOT_FREE", lang)).toBe(e.notFree);
      expect(rewardCodesErrorText("new row violates row-level security policy", lang)).toBe(
        e.notApproved,
      );
      expect(rewardCodesErrorText("TOO_MANY_CODES", lang)).not.toContain("TOO_MANY_CODES");
    }
    expect(rewardCodesErrorText("TOO_MANY_CODES", "pt")).not.toBe(
      rewardCodesErrorText("TOO_MANY_CODES", "en"),
    );
  });
});

describe("redeem_reward answer (0087)", () => {
  it("returns the pool code as deliveredCode", () => {
    expect(
      parseRedemption({
        redemption_id: "r1",
        code: "EK-ABC",
        delivered_code: "DESC10",
        duplicate: false,
      }),
    ).toEqual({ redemptionId: "r1", code: "EK-ABC", deliveredCode: "DESC10", duplicate: false });
  });

  it("no pool → deliveredCode null; a repeated request keeps the same code", () => {
    expect(
      parseRedemption({ redemption_id: "r1", code: "EK-ABC", delivered_code: null }),
    ).toMatchObject({ deliveredCode: null, duplicate: false });
    expect(
      parseRedemption({
        redemption_id: "r1",
        code: "EK-A",
        delivered_code: "X1Y",
        duplicate: true,
      }),
    ).toMatchObject({ deliveredCode: "X1Y", duplicate: true });
  });

  it("refuses an answer without the redemption and the EK code", () => {
    expect(() => parseRedemption(null)).toThrow();
    expect(() => parseRedemption({ code: "EK-A" })).toThrow();
  });
});

describe("validate_voucher states (0087)", () => {
  const base = {
    redeemed_at: "2026-11-01T10:00:00Z",
    title_pt: "Café",
    title_en: "Coffee",
    cost_points: 100,
  };

  it("validated is the only accepted state", () => {
    const v: VoucherCheck = { ...base, status: "validated", used_at: "2026-11-28T10:00:00Z" };
    expect(voucherResultText(v, "pt")).toEqual({ ok: true, text: REWARD_CODES_TXT.pt.validated });
    expect(voucherResultText(v, "en").text).toBe(REWARD_CODES_TXT.en.validated);
  });

  it("already_used shows when it was used", () => {
    const v: VoucherCheck = { ...base, status: "already_used", used_at: "2026-11-28T10:00:00Z" };
    const r = voucherResultText(v, "pt");
    expect(r.ok).toBe(false);
    expect(r.text).toMatch(/já tinha sido usado em .*2026/);
  });

  it("expired gives the date and says the voucher was not used", () => {
    const v: VoucherCheck = { ...base, status: "expired", valid_until: "2026-11-27" };
    expect(voucherResultText(v, "pt")).toEqual({
      ok: false,
      text: "Esta recompensa expirou em 27 de novembro de 2026. O voucher não foi aceite nem marcado como usado.",
    });
    expect(voucherResultText(v, "en").text).toMatch(/^This reward expired on 27 November 2026\./);
  });
});

describe("reward photo and type", () => {
  it("accepts JPG/PNG/WebP up to 3 MB", () => {
    expect(checkRewardImage({ type: "image/webp", size: 3 * 1024 * 1024 })).toBeNull();
    expect(checkRewardImage({ type: "image/png", size: 3 * 1024 * 1024 + 1 })).toBe("size");
    expect(checkRewardImage({ type: "image/gif", size: 10 })).toBe("type");
    expect(checkRewardImage({ type: "image/heic", size: 10 })).toBe("type");
  });

  it("path is <business_id>/<uuid>.<ext>, as the bucket policies expect", () => {
    expect(rewardImagePath(BIZ, "image/jpeg", FILE)).toBe(`${BIZ}/${FILE}.jpg`);
    expect(rewardImagePath(BIZ, "image/webp", FILE)).toBe(`${BIZ}/${FILE}.webp`);
    const url = `https://x.supabase.co/storage/v1/object/public/reward-images/${BIZ}/${FILE}.png`;
    expect(rewardImagePathFromUrl(url)).toBe(`${BIZ}/${FILE}.png`);
    expect(
      rewardImagePathFromUrl("https://x.supabase.co/storage/v1/object/public/avatars/a.png"),
    ).toBeNull();
  });

  it("the form keeps image_url within 500 characters and kind within the 0086 list", () => {
    const ok = {
      businessId: BIZ,
      titlePt: "Café",
      titleEn: "",
      descriptionPt: "",
      descriptionEn: "",
      costPoints: 100,
      stock: null,
      validUntil: null,
      active: true,
    };
    expect(rewardSchema.parse(ok)).toMatchObject({ imageUrl: null, kind: null });
    expect(rewardSchema.safeParse({ ...ok, kind: "discount" }).success).toBe(true);
    expect(rewardSchema.safeParse({ ...ok, kind: "cash" }).success).toBe(false);
    const url = `https://x.supabase.co/${"a".repeat(480)}`;
    expect(rewardSchema.safeParse({ ...ok, imageUrl: url.slice(0, 500) }).success).toBe(true);
    expect(
      rewardSchema.safeParse({ ...ok, imageUrl: url + "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb" }).success,
    ).toBe(false);
  });
});

describe("texts once 0087 is applied", () => {
  it("deadline notice promises unused vouchers stop being accepted; stock mentions codes", () => {
    expect(REWARD_TERMS_TXT.pt.deadlineNotice).toMatch(
      /os vouchers por usar deixam de ser aceites depois da data/,
    );
    expect(REWARD_TERMS_TXT.pt.stockHelp).toMatch(/número de códigos livres/);
    expect(REWARD_TERMS_TXT.en.stockHelp).toMatch(/free codes/);
  });
});

describe("migrations 0084, 0086 and 0087 are registered byte for byte", () => {
  const root = process.cwd();
  const sha = (p: string) =>
    createHash("sha256")
      .update(readFileSync(join(root, p)))
      .digest("hex");
  const files: [string, string][] = [
    ["0084_business_proof", "45a2e1e6e97915c363a0624fa927d49774166457bfcc8aa77c02c87aa2dce260"],
    ["0086_reward_kind", "212e581b5390659f6e7fee84cc7f31a18516df8b7bb8feed01f4878478dd6aa3"],
    [
      "0087_reward_images_and_codes",
      "2183bee0019c8c4523ae3775d55fd68d1f70f5f5eb538d74f233a6c22ba41f8a",
    ],
  ];

  it("same sha256 in the proposal and the migration", () => {
    for (const [tag, hash] of files) {
      expect(sha(`docs/security/propostas/${tag}.sql`)).toBe(hash);
      expect(sha(`drizzle/migrations/${tag}.sql`)).toBe(hash);
    }
  });

  it("journal entries 80–82 after 0083, with chained snapshots", () => {
    const journal = JSON.parse(
      readFileSync(join(root, "drizzle/migrations/meta/_journal.json"), "utf8"),
    ) as { entries: { idx: number; when: number; tag: string }[] };
    // From 0083 on (later migrations may follow; they don't change these entries).
    const from = journal.entries.findIndex((e) => e.tag === "0083_rewards_limits");
    const tail = journal.entries
      .slice(from, from + 4)
      .map(({ idx, when, tag }) => [idx, when, tag]);
    expect(tail).toEqual([
      [79, 1796900000000, "0083_rewards_limits"],
      [80, 1797000000000, "0084_business_proof"],
      [81, 1797100000000, "0086_reward_kind"],
      [82, 1797200000000, "0087_reward_images_and_codes"],
    ]);
    const snap = (n: string) =>
      JSON.parse(
        readFileSync(join(root, `drizzle/migrations/meta/${n}_snapshot.json`), "utf8"),
      ) as {
        id: string;
        prevId: string;
      };
    expect(snap("0084").prevId).toBe(snap("0083").id);
    expect(snap("0086").prevId).toBe(snap("0084").id);
    expect(snap("0087").prevId).toBe(snap("0086").id);
  });
});
