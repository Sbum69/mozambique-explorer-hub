import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  BUSINESS_PROOF_ENABLED,
  PROOF_MAX_BYTES,
  isUnavailable,
  proofPath,
  validateProofs,
  type ProofFile,
} from "./business-proof";

const pdf = (kind: ProofFile["kind"], size = 1000): ProofFile => ({
  kind,
  file: { name: "a.pdf", size, type: "application/pdf" },
});
const jpg = (kind: ProofFile["kind"]): ProofFile => ({
  kind,
  file: { name: "a.jpg", size: 1000, type: "image/jpeg" },
});

describe("business proof (proposal 0084)", () => {
  it("is off by default (the migration is not applied)", () => {
    expect(BUSINESS_PROOF_ENABLED).toBe(false);
  });

  it("a registered business needs a licence, registry or NUIT", () => {
    expect(validateProofs("formal", [])).toBe("PROOF_REQUIRED");
    expect(validateProofs("formal", [jpg("site_photo")])).toBe("PROOF_REQUIRED");
    expect(validateProofs("formal", [pdf("nuit")])).toBeNull();
  });

  it("an informal community business needs a letter and a photo of the place", () => {
    expect(validateProofs("community", [jpg("site_photo")])).toBe("LETTER_REQUIRED");
    expect(validateProofs("community", [pdf("association_letter")])).toBe("PHOTO_REQUIRED");
    expect(
      validateProofs("community", [pdf("community_leader_letter"), jpg("site_photo")]),
    ).toBeNull();
  });

  it("refuses big files, other types and PDF as a photo", () => {
    expect(validateProofs("formal", [pdf("license", PROOF_MAX_BYTES + 1)])).toBe("FILE_TOO_BIG");
    expect(
      validateProofs("formal", [
        { kind: "license", file: { name: "x.svg", size: 1, type: "image/svg+xml" } },
      ]),
    ).toBe("FILE_TYPE");
    expect(validateProofs("community", [pdf("association_letter"), pdf("site_photo")])).toBe(
      "FILE_TYPE",
    );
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
});
