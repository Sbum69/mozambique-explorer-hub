import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ExternalLink, FileCheck2, Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";

import { useConfirm } from "@/components/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useLang } from "@/contexts/LanguageContext";
import {
  decideBusinessDocument,
  fetchBusinessDocuments,
  signedProofUrl,
  type DocumentRow,
} from "@/lib/business-proof";
import { BUSINESS_PROOF_TXT } from "@/lib/page-texts";

/** Admin: the proofs a business sent (migration 0084), opened by 60-second signed URLs. */
export function BusinessProofsPanel({ businessId }: { businessId: string }) {
  const { lang } = useLang();
  const t = BUSINESS_PROOF_TXT[lang];
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const [confirm, confirmDialog] = useConfirm();
  const [busy, setBusy] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const key = ["business-documents", businessId];
  const q = useQuery({
    queryKey: key,
    queryFn: () => fetchBusinessDocuments(businessId),
    enabled: open,
  });

  const openFile = async (d: DocumentRow) => {
    setBusy(d.id);
    try {
      const url = await signedProofUrl(d.storage_path);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch {
      toast.error(t.adminLoadError);
    } finally {
      setBusy(null);
    }
  };

  const decide = async (d: DocumentRow, decision: "approved" | "rejected", why?: string) => {
    setBusy(d.id);
    try {
      await decideBusinessDocument(d.id, decision, why);
      toast.success(t.adminDone);
      setRejecting(null);
      await qc.invalidateQueries({ queryKey: key });
    } catch {
      toast.error(t.adminError);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mt-2">
      {confirmDialog}
      <Button size="sm" variant="outline" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <FileCheck2 className="size-4" /> {open ? t.adminHide : t.adminShow}
      </Button>
      {open && (
        <div className="mt-2 rounded-md border border-border p-3 text-sm">
          <p className="eyebrow text-muted-foreground">{t.adminTitle}</p>
          {q.isLoading ? (
            <Loader2 className="mt-2 size-4 animate-spin text-muted-foreground" />
          ) : q.isError ? (
            <p className="mt-1 text-destructive">{t.adminLoadError}</p>
          ) : q.data?.status === "unavailable" ? (
            <p className="mt-1 text-muted-foreground">{t.adminUnavailable}</p>
          ) : !q.data?.rows.length ? (
            <p className="mt-1 text-muted-foreground">{t.adminNone}</p>
          ) : (
            <ul className="mt-2 space-y-3">
              {q.data.rows.map((d) => (
                <li key={d.id} className="border-t border-border pt-2 first:border-0 first:pt-0">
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
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy === d.id}
                      onClick={() => openFile(d)}
                    >
                      <ExternalLink className="size-4" /> {t.adminOpen}
                    </Button>
                  </div>
                  {d.reason && <p className="text-xs text-muted-foreground mt-1">{d.reason}</p>}
                  {d.status === "pending" && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        disabled={busy === d.id}
                        onClick={async () => {
                          if (
                            await confirm({
                              title: t.adminConfirmApprove,
                              confirmLabel: t.adminApprove,
                            })
                          )
                            await decide(d, "approved");
                        }}
                      >
                        <CheckCircle2 className="size-4" /> {t.adminApprove}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={busy === d.id}
                        onClick={() => {
                          setReason("");
                          setRejecting(rejecting === d.id ? null : d.id);
                        }}
                      >
                        <XCircle className="size-4" /> {t.adminReject}
                      </Button>
                    </div>
                  )}
                  {rejecting === d.id && (
                    <div className="mt-2 grid gap-2">
                      <label className="text-xs font-medium" htmlFor={`proof-reason-${d.id}`}>
                        {t.adminReason}
                      </label>
                      <textarea
                        id={`proof-reason-${d.id}`}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        maxLength={500}
                        rows={2}
                        className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm"
                      />
                      <Button
                        size="sm"
                        variant="destructive"
                        className="justify-self-start"
                        disabled={reason.trim().length < 3 || busy === d.id}
                        onClick={() => decide(d, "rejected", reason.trim())}
                      >
                        {t.adminReject}
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
