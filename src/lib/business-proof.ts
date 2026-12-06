import { supabase } from "@/integrations/supabase/client";

/**
 * Proof that a business is real (migration 0084, applied on 28/11/2026: drizzle/migrations/).
 * On by default: only VITE_BUSINESS_PROOF=off turns it off.
 * Without the table or the bucket every call answers "unavailable" and registration still works.
 */
export const BUSINESS_PROOF_ENABLED = proofEnabled(import.meta.env.VITE_BUSINESS_PROOF);

/** The switch: everything except "off" (any case, spaces ignored) leaves the proof on. */
export function proofEnabled(flag: string | undefined): boolean {
  return (flag ?? "").trim().toLowerCase() !== "off";
}

export const BUSINESS_PROOFS_BUCKET = "business-proofs";
export const PROOF_MAX_BYTES = 5 * 1024 * 1024;
export const PROOF_MIME = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "application/pdf",
] as const;

/**
 * One proof of any of these kinds is enough (a document or a photo of the place).
 * [DECIDIR PELO ADVOGADO] the accepted list.
 */
export const PROOF_KINDS = [
  "license",
  "commercial_registry",
  "nuit",
  "association_letter",
  "community_leader_letter",
  "site_photo",
] as const;
export type ProofKind = (typeof PROOF_KINDS)[number];

export interface ProofFile {
  kind: ProofKind;
  file: { name: string; size: number; type: string };
}

export type ProofError = "PROOF_REQUIRED" | "FILE_TOO_BIG" | "FILE_TYPE";

/** What the form must have before sending (null = ok): at least one valid file, of any kind. */
export function validateProofs(files: ProofFile[]): ProofError | null {
  for (const { file, kind } of files) {
    if (!(PROOF_MIME as readonly string[]).includes(file.type)) return "FILE_TYPE";
    if (kind === "site_photo" && file.type === "application/pdf") return "FILE_TYPE";
    if (file.size > PROOF_MAX_BYTES) return "FILE_TOO_BIG";
  }
  return files.length ? null : "PROOF_REQUIRED";
}

/** The database refused to approve a business without proof (proposal 0090). */
export function isProofRequiredError(message: string | null | undefined): boolean {
  return /\bPROOF_REQUIRED\b/.test(message ?? "");
}

/** <uid>/<business id>/<kind>-<n>.<ext>: the path the 0084 policies expect. */
export function proofPath(
  uid: string,
  businessId: string,
  kind: ProofKind,
  n: number,
  name: string,
) {
  const ext = (name.split(".").pop() ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 5);
  return `${uid}/${businessId}/${kind}-${n}-${Date.now()}${ext ? `.${ext}` : ""}`;
}

/** business_documents is not in types.ts (not regenerated for 0084): a narrow untyped client. */
type Loose = {
  from: (t: string) => {
    insert: (row: Record<string, unknown>) => Promise<{ error: DbError | null }>;
    select: (cols: string) => {
      eq: (
        c: string,
        v: string,
      ) => {
        order: (
          c: string,
          o: { ascending: boolean },
        ) => Promise<{ data: DocumentRow[] | null; error: DbError | null }>;
      };
    };
  };
  rpc: (fn: string, args: Record<string, unknown>) => Promise<{ error: DbError | null }>;
};
interface DbError {
  code?: string;
  message: string;
}
const loose = () => supabase as unknown as Loose;

/** Missing table / function / bucket = the feature is not available in this database. */
export function isUnavailable(e: { code?: string; message?: string } | null | undefined): boolean {
  if (!e) return false;
  return (
    ["42P01", "42883", "PGRST202", "PGRST205"].includes(e.code ?? "") ||
    /bucket not found|could not find the (table|function)|does not exist/i.test(e.message ?? "")
  );
}

export type UploadOutcome = { status: "ok" | "unavailable" | "failed"; sent: number };

/** Uploads the files and records each one as pending. Stops at the first failure. */
export async function uploadBusinessProofs(
  uid: string,
  businessId: string,
  files: (ProofFile & { file: File })[],
): Promise<UploadOutcome> {
  let sent = 0;
  for (const [i, { kind, file }] of files.entries()) {
    const path = proofPath(uid, businessId, kind, i + 1, file.name);
    const up = await supabase.storage
      .from(BUSINESS_PROOFS_BUCKET)
      .upload(path, file, { contentType: file.type, upsert: false });
    if (up.error) return { status: isUnavailable(up.error) ? "unavailable" : "failed", sent };
    const { error } = await loose()
      .from("business_documents")
      .insert({ business_id: businessId, kind, storage_path: path });
    if (error) return { status: isUnavailable(error) ? "unavailable" : "failed", sent };
    sent++;
  }
  return { status: "ok", sent };
}

export interface DocumentRow {
  id: string;
  kind: ProofKind;
  storage_path: string;
  status: "pending" | "approved" | "rejected";
  reason: string | null;
  created_at: string;
  decided_at: string | null;
}

/** Signed URLs live 60 s: enough to open the file, too short to pass around. */
export const SIGNED_URL_SECONDS = 60;

export async function fetchBusinessDocuments(
  businessId: string,
): Promise<{ status: "ok"; rows: DocumentRow[] } | { status: "unavailable" }> {
  const { data, error } = await loose()
    .from("business_documents")
    .select("id, kind, storage_path, status, reason, created_at, decided_at")
    .eq("business_id", businessId)
    .order("created_at", { ascending: false });
  if (error) {
    if (isUnavailable(error)) return { status: "unavailable" };
    throw new Error(error.message);
  }
  return { status: "ok", rows: data ?? [] };
}

export async function signedProofUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(BUSINESS_PROOFS_BUCKET)
    .createSignedUrl(path, SIGNED_URL_SECONDS);
  if (error || !data) throw new Error(error?.message ?? "signed url");
  return data.signedUrl;
}

export async function decideBusinessDocument(
  id: string,
  decision: "approved" | "rejected",
  reason?: string,
): Promise<void> {
  const { error } = await loose().rpc("admin_decide_business_document", {
    _id: id,
    _decision: decision,
    _reason: reason ?? null,
  });
  if (error) throw new Error(error.message);
}

type ProofCountRow = { business_id: string; status: DocumentRow["status"] };

/**
 * Proofs per business id that still count for approval (not rejected), for the admin list.
 * Same rule as proposal 0090 in admin_decide_business. null = the table is not available.
 */
export async function fetchProofCounts(): Promise<Map<string, number> | null> {
  const client = supabase as unknown as {
    from: (t: string) => {
      select: (c: string) => Promise<{ data: ProofCountRow[] | null; error: DbError | null }>;
    };
  };
  const { data, error } = await client.from("business_documents").select("business_id, status");
  if (error) {
    if (isUnavailable(error)) return null;
    throw new Error(error.message);
  }
  return countProofs(data ?? []);
}

export function countProofs(rows: ProofCountRow[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const { business_id, status } of rows)
    if (status !== "rejected") counts.set(business_id, (counts.get(business_id) ?? 0) + 1);
  return counts;
}

/** Form state of the proof section (BusinessProofFields): one kind, one file. */
export interface ProofState {
  kind: ProofKind;
  file: File | null;
}

export const INITIAL_PROOF: ProofState = { kind: "license", file: null };

/** The chosen file, as validateProofs/uploadBusinessProofs expect it. */
export function proofFiles(s: ProofState): (ProofFile & { file: File })[] {
  return s.file ? [{ kind: s.kind, file: s.file }] : [];
}
