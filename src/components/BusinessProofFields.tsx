import { useId } from "react";
import { FileCheck2, ShieldCheck } from "lucide-react";

import { useLang } from "@/contexts/LanguageContext";
import { PROOF_KINDS, PROOF_MIME, type ProofState } from "@/lib/business-proof";
import { BUSINESS_PROOF_TXT } from "@/lib/page-texts";

const inputClass =
  "w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground file:mr-3 file:rounded-md file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-sm file:text-accent-foreground";
const ACCEPT_ANY = PROOF_MIME.join(",");
const ACCEPT_IMAGES = PROOF_MIME.filter((m) => m.startsWith("image/")).join(",");

/**
 * One proof of any kind: a document or a photo of the place. Used in the registration form
 * (with the frame) and in the business panel to send another proof (bare).
 */
export function BusinessProofFields({
  value,
  onChange,
  bare,
}: {
  value: ProofState;
  onChange: (v: ProofState) => void;
  /** Without the fieldset frame and title (the business panel has its own). */
  bare?: boolean;
}) {
  const { lang } = useLang();
  const t = BUSINESS_PROOF_TXT[lang];
  const id = useId();
  const set = (p: Partial<ProofState>) => onChange({ ...value, ...p });

  const fields = (
    <div className="grid gap-3">
      <label className="block text-sm" htmlFor={`${id}-kind`}>
        <span className="font-medium">{t.docKind}</span>
        <select
          id={`${id}-kind`}
          className={`${inputClass} mt-1`}
          value={value.kind}
          onChange={(e) => set({ kind: e.target.value as ProofState["kind"] })}
        >
          {PROOF_KINDS.map((k) => (
            <option key={k} value={k}>
              {t.kinds[k]}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm" htmlFor={`${id}-file`}>
        <span className="font-medium">{t.file}</span>
        <input
          // A new key clears the chosen file when the form is reset.
          key={value.file ? "chosen" : "empty"}
          id={`${id}-file`}
          type="file"
          accept={value.kind === "site_photo" ? ACCEPT_IMAGES : ACCEPT_ANY}
          className={`${inputClass} mt-1`}
          onChange={(e) => set({ file: e.target.files?.[0] ?? null })}
        />
      </label>
    </div>
  );

  if (bare) return fields;

  return (
    <fieldset className="mt-6 rounded-lg border border-border p-4">
      <legend className="px-1 font-semibold flex items-center gap-2">
        <FileCheck2 className="size-4 text-primary" aria-hidden="true" />
        {t.title}
      </legend>
      <p className="mb-3 flex items-start gap-2 text-sm text-muted-foreground">
        <ShieldCheck className="size-4 mt-0.5 shrink-0 text-primary" aria-hidden="true" />
        {t.intro}
      </p>
      {fields}
    </fieldset>
  );
}
