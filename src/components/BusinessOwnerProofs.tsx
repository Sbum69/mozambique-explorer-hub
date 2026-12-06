import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileCheck2, Loader2, RefreshCw, ShieldCheck, Upload } from "lucide-react";
import { toast } from "sonner";

import { BusinessProofFields } from "@/components/BusinessProofFields";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import {
  INITIAL_PROOF,
  fetchBusinessDocuments,
  proofFiles,
  uploadBusinessProofs,
  validateProofs,
  type ProofState,
} from "@/lib/business-proof";
import { BUSINESS_PROOF_TXT } from "@/lib/page-texts";

/**
 * Business panel: the proofs this business sent (pending / approved / rejected with the reason)
 * and a form to send another one. Same upload path and rules as the registration (0084).
 */
export function BusinessOwnerProofs({ businessId }: { businessId: string }) {
  const { lang } = useLang();
  const t = BUSINESS_PROOF_TXT[lang];
  const { authUser } = useAuth();
  const qc = useQueryClient();
  const key = ["business-documents", businessId];
  const q = useQuery({ queryKey: key, queryFn: () => fetchBusinessDocuments(businessId) });
  const [proof, setProof] = useState<ProofState>(INITIAL_PROOF);
  const [sending, setSending] = useState(false);
  const fmt = (d: string) =>
    new Date(d).toLocaleDateString(lang === "pt" ? "pt-PT" : "en-GB", {
      timeZone: "Africa/Maputo",
    });

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!authUser) return;
    const files = proofFiles(proof);
    const problem = validateProofs(files);
    if (problem) {
      toast.error(t.errors[problem]);
      return;
    }
    setSending(true);
    try {
      const outcome = await uploadBusinessProofs(authUser.id, businessId, files);
      if (outcome.status === "ok") {
        toast.success(t.ownerSent);
        setProof(INITIAL_PROOF);
      } else {
        toast.error(outcome.status === "unavailable" ? t.unavailable : t.ownerFailed);
      }
    } catch {
      toast.error(t.ownerFailed);
    } finally {
      setSending(false);
      await qc.invalidateQueries({ queryKey: key });
    }
  };

  const rows = q.data?.status === "ok" ? q.data.rows : [];

  return (
    <section
      aria-labelledby="business-proofs-title"
      className="space-y-3 bg-card border border-border rounded-lg p-5"
    >
      <div>
        <p className="eyebrow text-muted-foreground">{t.title}</p>
        <h2 id="business-proofs-title" className="text-xl flex items-center gap-2">
          <FileCheck2 className="size-5 text-primary" aria-hidden="true" />
          {t.ownerTitle}
        </h2>
        <p className="mt-1 flex items-start gap-2 text-sm text-muted-foreground">
          <ShieldCheck className="size-4 mt-0.5 shrink-0 text-primary" aria-hidden="true" />
          {t.intro}
        </p>
      </div>

      {q.isLoading ? (
        <p aria-busy="true" className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          {t.ownerLoading}
        </p>
      ) : q.isError ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
          <span className="text-destructive">{t.adminLoadError}</span>
          <Button size="sm" variant="outline" onClick={() => void q.refetch()}>
            <RefreshCw className="size-4" aria-hidden="true" />
            {lang === "pt" ? "Tentar novamente" : "Try again"}
          </Button>
        </div>
      ) : q.data?.status === "unavailable" ? (
        <p className="text-sm text-muted-foreground">{t.unavailable}</p>
      ) : (
        <>
          {rows.length === 0 ? (
            <p role="status" className="text-sm text-attention">
              {t.ownerNone}
            </p>
          ) : (
            <ul className="divide-y divide-border rounded-md border border-border">
              {rows.map((d) => (
                <li key={d.id} className="p-3 text-sm space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{t.kinds[d.kind]}</span>
                    <Badge
                      variant="outline"
                      className={
                        d.status === "rejected"
                          ? "border-destructive text-destructive"
                          : d.status === "pending"
                            ? "border-attention text-attention"
                            : "border-transparent bg-primary text-primary-foreground"
                      }
                    >
                      {t.status[d.status]}
                    </Badge>
                    <span className="eyebrow text-muted-foreground">
                      {t.ownerSentOn} {fmt(d.created_at)}
                    </span>
                  </div>
                  {d.status === "rejected" && d.reason && (
                    <p className="text-destructive">
                      {t.reasonLabel}: {d.reason}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
          {rows.length > 0 && rows.every((d) => d.status === "rejected") && (
            <p role="status" className="text-sm text-attention">
              {t.ownerAllRejected}
            </p>
          )}
          <form onSubmit={send} className="space-y-3 border-t border-border pt-3">
            <BusinessProofFields value={proof} onChange={setProof} bare />
            <Button type="submit" disabled={sending || !proof.file} aria-busy={sending}>
              {sending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="size-4" aria-hidden="true" />
              )}
              {sending ? t.ownerSending : rows.length ? t.ownerAnother : t.ownerSend}
            </Button>
          </form>
        </>
      )}
    </section>
  );
}
