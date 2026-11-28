import { FileCheck2, ShieldCheck } from "lucide-react";

import { useLang } from "@/contexts/LanguageContext";
import { FORMAL_KINDS, LETTER_KINDS, PROOF_MIME, type ProofState } from "@/lib/business-proof";
import { BUSINESS_PROOF_TXT } from "@/lib/page-texts";

const inputClass =
  "w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground file:mr-3 file:rounded-md file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-sm file:text-accent-foreground";
const ACCEPT_ANY = PROOF_MIME.join(",");
const ACCEPT_IMAGES = PROOF_MIME.filter((m) => m.startsWith("image/")).join(",");

/** Proof section of the registration form (shown only with BUSINESS_PROOF_ENABLED). */
export function BusinessProofFields({
  value,
  onChange,
}: {
  value: ProofState;
  onChange: (v: ProofState) => void;
}) {
  const { lang } = useLang();
  const t = BUSINESS_PROOF_TXT[lang];
  const set = (p: Partial<ProofState>) => onChange({ ...value, ...p });

  return (
    <fieldset className="mt-6 rounded-[10px] border border-border p-4">
      <legend className="px-1 font-semibold flex items-center gap-2">
        <FileCheck2 className="size-4 text-primary" aria-hidden="true" />
        {t.title}
      </legend>
      <p className="text-sm text-muted-foreground">{t.intro}</p>

      <div className="mt-3 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={t.title}>
        {(["formal", "community"] as const).map((track) => (
          <label
            key={track}
            className={`flex cursor-pointer items-start gap-2 rounded-md border p-3 text-sm ${
              value.track === track ? "border-primary bg-accent" : "border-border"
            }`}
          >
            <input
              type="radio"
              name="proof-track"
              className="mt-1 accent-[var(--primary)]"
              checked={value.track === track}
              onChange={() => set({ track })}
            />
            <span>
              <span className="font-medium">
                {track === "formal" ? t.trackFormal : t.trackCommunity}
              </span>
              <span className="block text-xs text-muted-foreground">
                {track === "formal" ? t.formalHint : t.communityHint}
              </span>
            </span>
          </label>
        ))}
      </div>

      {value.track === "formal" ? (
        <div className="mt-4 grid gap-3">
          <label className="block text-sm">
            <span className="font-medium">{t.docKind}</span>
            <select
              className={`${inputClass} mt-1`}
              value={value.formalKind}
              onChange={(e) => set({ formalKind: e.target.value as ProofState["formalKind"] })}
            >
              {FORMAL_KINDS.map((k) => (
                <option key={k} value={k}>
                  {t.kinds[k]}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium">{t.file}</span>
            <input
              type="file"
              accept={ACCEPT_ANY}
              className={`${inputClass} mt-1`}
              onChange={(e) => set({ formalFile: e.target.files?.[0] ?? null })}
            />
          </label>
        </div>
      ) : (
        <div className="mt-4 grid gap-3">
          <label className="block text-sm">
            <span className="font-medium">{t.docKind}</span>
            <select
              className={`${inputClass} mt-1`}
              value={value.letterKind}
              onChange={(e) => set({ letterKind: e.target.value as ProofState["letterKind"] })}
            >
              {LETTER_KINDS.map((k) => (
                <option key={k} value={k}>
                  {t.kinds[k]}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium">{t.file}</span>
            <input
              type="file"
              accept={ACCEPT_ANY}
              className={`${inputClass} mt-1`}
              onChange={(e) => set({ letterFile: e.target.files?.[0] ?? null })}
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium">{t.photos}</span>
            <input
              type="file"
              accept={ACCEPT_IMAGES}
              multiple
              className={`${inputClass} mt-1`}
              onChange={(e) => set({ photos: Array.from(e.target.files ?? []) })}
            />
          </label>
        </div>
      )}

      <p className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden="true" />
        {t.privacy}
      </p>
    </fieldset>
  );
}
