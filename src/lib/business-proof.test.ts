import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  BUSINESS_PROOF_ENABLED,
  INITIAL_PROOF,
  PROOF_KINDS,
  PROOF_MAX_BYTES,
  countProofs,
  isProofRequiredError,
  isUnavailable,
  proofEnabled,
  proofFiles,
  proofPath,
  validateProofs,
  type ProofFile,
} from "./business-proof";
import { BUSINESS_PROOF_TXT } from "./page-texts";

const pdf = (kind: ProofFile["kind"], size = 1000): ProofFile => ({
  kind,
  file: { name: "a.pdf", size, type: "application/pdf" },
});
const jpg = (kind: ProofFile["kind"]): ProofFile => ({
  kind,
  file: { name: "a.jpg", size: 1000, type: "image/jpeg" },
});

describe("business proof (0084)", () => {
  it("is on by default; only VITE_BUSINESS_PROOF=off turns it off", () => {
    expect(BUSINESS_PROOF_ENABLED).toBe(true);
    expect(proofEnabled(undefined)).toBe(true);
    expect(proofEnabled("")).toBe(true);
    expect(proofEnabled("on")).toBe(true);
    expect(proofEnabled("off")).toBe(false);
    expect(proofEnabled(" OFF ")).toBe(false);
  });

  it("one proof of any kind is enough, and none is not", () => {
    expect(validateProofs([])).toBe("PROOF_REQUIRED");
    for (const kind of PROOF_KINDS) expect(validateProofs([jpg(kind)])).toBeNull();
    // A letter alone or a photo alone is enough (no more "letter AND photo").
    expect(validateProofs([pdf("community_leader_letter")])).toBeNull();
    expect(validateProofs([jpg("site_photo")])).toBeNull();
    expect(validateProofs([pdf("nuit")])).toBeNull();
  });

  it("refuses big files, other types and PDF as a photo", () => {
    expect(validateProofs([pdf("license", PROOF_MAX_BYTES + 1)])).toBe("FILE_TOO_BIG");
    expect(
      validateProofs([
        { kind: "license", file: { name: "x.svg", size: 1, type: "image/svg+xml" } },
      ]),
    ).toBe("FILE_TYPE");
    expect(validateProofs([pdf("site_photo")])).toBe("FILE_TYPE");
  });

  it("the form gives one file of the chosen kind, or nothing", () => {
    expect(proofFiles(INITIAL_PROOF)).toEqual([]);
    const file = new File(["x"], "foto.jpg", { type: "image/jpeg" });
    expect(proofFiles({ kind: "site_photo", file })).toEqual([{ kind: "site_photo", file }]);
  });

  it("every error and kind has a text in PT and EN", () => {
    for (const lang of ["pt", "en"] as const) {
      const t = BUSINESS_PROOF_TXT[lang];
      for (const e of ["PROOF_REQUIRED", "FILE_TOO_BIG", "FILE_TYPE"] as const)
        expect(t.errors[e].length).toBeGreaterThan(5);
      for (const k of PROOF_KINDS) expect(t.kinds[k].length).toBeGreaterThan(2);
    }
    expect(BUSINESS_PROOF_TXT.pt.intro).toBe(
      "Envia um documento ou uma fotografia que mostre que o negócio existe. Só a administração vê.",
    );
    expect(BUSINESS_PROOF_TXT.pt.adminProofRequired).toBe(
      "Este negócio ainda não enviou nenhuma prova",
    );
  });

  it("recognises the database's PROOF_REQUIRED (proposal 0090)", () => {
    expect(isProofRequiredError("PROOF_REQUIRED")).toBe(true);
    expect(isProofRequiredError("P0001: PROOF_REQUIRED")).toBe(true);
    expect(isProofRequiredError("NOT_PENDING")).toBe(false);
    expect(isProofRequiredError(undefined)).toBe(false);
  });

  it("counts the proofs per business for the admin list", () => {
    const c = countProofs([
      { business_id: "a", status: "pending" },
      { business_id: "a", status: "approved" },
      { business_id: "b", status: "pending" },
      { business_id: "b", status: "rejected" },
      { business_id: "r", status: "rejected" },
    ]);
    expect(c.get("a")).toBe(2);
    expect(c.get("b")).toBe(1);
    // Rejected proofs do not count (rule of proposal 0090).
    expect(c.get("r")).toBeUndefined();
    expect(c.get("z")).toBeUndefined();
  });

  it("builds the path the 0084 policies and check expect", () => {
    const uid = "11111111-1111-4111-8111-111111111111";
    const biz = "22222222-2222-4222-8222-222222222222";
    const p = proofPath(uid, biz, "license", 1, "Alvará Final.PDF");
    expect(p.startsWith(`${uid}/${biz}/`)).toBe(true);
    expect(p).toMatch(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[A-Za-z0-9._-]{1,120}$/);
    expect(p.endsWith(".pdf")).toBe(true);
  });

  it("treats a missing table, function or bucket as 'unavailable', not as an error", () => {
    expect(isUnavailable({ code: "PGRST205", message: "Could not find the table" })).toBe(true);
    expect(isUnavailable({ code: "42P01", message: "relation does not exist" })).toBe(true);
    expect(isUnavailable({ message: "Bucket not found" })).toBe(true);
    expect(isUnavailable({ code: "42501", message: "permission denied" })).toBe(false);
    expect(isUnavailable(null)).toBe(false);
  });

  it("0084 keeps RLS, gives anon nothing and is registered as a migration (applied 28/11/2026)", () => {
    const root = process.cwd();
    const sql = readFileSync(join(root, "docs/security/propostas/0084_business_proof.sql"), "utf8");
    expect(sql).toContain("ENABLE ROW LEVEL SECURITY");
    expect(sql).toMatch(
      /REVOKE ALL ON public\.business_documents FROM PUBLIC, anon, authenticated/,
    );
    expect(sql).not.toMatch(/GRANT [^;]* TO anon/i);
    expect(sql).toContain("'business-proofs', 'business-proofs', false, 5242880");
    expect(sql).toContain("INSERT INTO public.admin_audit");
    const journal = readFileSync(join(root, "drizzle/migrations/meta/_journal.json"), "utf8");
    expect(journal).toContain('"tag": "0084_business_proof"');
    // The migration file is the proposal, byte for byte.
    expect(readFileSync(join(root, "drizzle/migrations/0084_business_proof.sql"), "utf8")).toBe(
      sql,
    );
    const test = readFileSync(join(root, "docs/security/testes/0084_business_proof.sql"), "utf8");
    expect(test.trimEnd()).toMatch(/ROLLBACK;[\s\S]*$/);
  });

  it("0090 stays a proposal: same rule as the UI, not in drizzle/migrations nor in the journal", () => {
    const root = process.cwd();
    const sql = readFileSync(
      join(root, "docs/security/propostas/0090_business_approval_needs_proof.sql"),
    );
    expect(createHash("sha256").update(sql).digest("hex")).toBe(
      "d269558c134d05287d0d8041b18695887b2367ba0d28054b8e33d2784526b763",
    );
    const text = sql.toString("utf8");
    expect(text).toContain("RAISE EXCEPTION 'PROOF_REQUIRED'");
    expect(text).toContain("status <> 'rejected'");
    expect(
      existsSync(join(root, "drizzle/migrations/0090_business_approval_needs_proof.sql")),
    ).toBe(false);
    const journal = readFileSync(join(root, "drizzle/migrations/meta/_journal.json"), "utf8");
    expect(journal).not.toContain("0090_");
  });
});

describe("0079 anon quotas per IP (applied on 05/12/2026)", () => {
  const root = process.cwd();
  const meta = (f: string) =>
    JSON.parse(readFileSync(join(root, "drizzle/migrations/meta", f), "utf8")) as {
      id: string;
      prevId: string;
      entries: { idx: number; tag: string; when: number }[];
    };

  it("is the applied file byte for byte, registered as journal idx 85 after 0089", () => {
    const sql = readFileSync(join(root, "drizzle/migrations/0079_anon_quotas_per_ip.sql"));
    expect(createHash("sha256").update(sql).digest("hex")).toBe(
      "23ae098ee3037ad809942f17d00016cfe247628972947cd8ad266e38dba84ef7",
    );
    // Without a visible IP it does not limit (everyone would share one counter).
    expect(sql.toString("utf8")).toMatch(/IN \('', 'unknown'\) THEN RETURN true/);
    const entries = meta("_journal.json").entries;
    const e = entries.find((x) => x.tag === "0079_anon_quotas_per_ip");
    expect(e).toMatchObject({ idx: 85, when: 1797500000000 });
    expect(entries.find((x) => x.idx === 84)?.tag).toBe("0089_platform_feedback");
    expect(meta("0079_snapshot.json").prevId).toBe(meta("0089_snapshot.json").id);
  });
});
