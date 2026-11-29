import { supabase } from "@/integrations/supabase/client";

/**
 * Proof that a business is real (migration 0084, applied on 28/11/2026: drizzle/migrations/).
 * Still off by default: VITE_BUSINESS_PROOF=on turns it on (decision pending, see the 0084 note).
 * Without the table or the bucket every call answers "unavailable" and registration still works.
 */
export const BUSINESS_PROOF_ENABLED = import.meta.env.VITE_BUSINESS_PROOF === "on";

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

/** Formal businesses: one of these. [DECIDIR PELO ADVOGADO] the accepted list. */
export const FORMAL_KINDS = ["license", "commercial_registry", "nuit"] as const;
/** Informal community businesses: one letter plus at least one photo of the place. */
export const LETTER_KINDS = ["association_letter", "community_leader_letter"] as const;
export type ProofKind =
  | (typeof FORMAL_KINDS)[number]
  | (typeof LETTER_KINDS)[number]
  | "site_photo";
export type ProofTrack = "formal" | "community";

export interface ProofFile {
  kind: ProofKind;
  file: { name: string; size: number; type: string };
}

export type ProofError =
  | "PROOF_REQUIRED"
  | "LETTER_REQUIRED"
  | "PHOTO_REQUIRED"
  | "FILE_TOO_BIG"
  | "FILE_TYPE";

/** What the form must have before registering (null = ok). */
export function validateProofs(track: ProofTrack, files: ProofFile[]): ProofError | null {
  for (const { file, kind } of files) {
    if (!(PROOF_MIME as readonly string[]).includes(file.type)) return "FILE_TYPE";
    if (kind === "site_photo" && file.type === "application/pdf") return "FILE_TYPE";
    if (file.size > PROOF_MAX_BYTES) return "FILE_TOO_BIG";
  }
  const has = (k: readonly string[]) => files.some((f) => k.includes(f.kind));
  if (track === "formal") return has(FORMAL_KINDS) ? null : "PROOF_REQUIRED";
  if (!has(LETTER_KINDS)) return "LETTER_REQUIRED";
  return has(["site_photo"]) ? null : "PHOTO_REQUIRED";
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

/** Form state of the proof section (BusinessProofFields). */
export interface ProofState {
  track: ProofTrack;
  formalKind: (typeof FORMAL_KINDS)[number];
  formalFile: File | null;
  letterKind: (typeof LETTER_KINDS)[number];
  letterFile: File | null;
  photos: File[];
}

export const INITIAL_PROOF: ProofState = {
  track: "formal",
  formalKind: "license",
  formalFile: null,
  letterKind: "association_letter",
  letterFile: null,
  photos: [],
};

/** The files of the chosen path, as validateProofs/uploadBusinessProofs expect them. */
export function proofFiles(s: ProofState): (ProofFile & { file: File })[] {
  if (s.track === "formal") return s.formalFile ? [{ kind: s.formalKind, file: s.formalFile }] : [];
  return [
    ...(s.letterFile ? [{ kind: s.letterKind as ProofKind, file: s.letterFile }] : []),
    ...s.photos.map((file) => ({ kind: "site_photo" as const, file })),
  ];
}
