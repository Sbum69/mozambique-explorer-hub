import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { useConfirm } from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { useLang } from "@/contexts/LanguageContext";
import { listDeletedAccountFiles, removeDeletedAccountFiles } from "@/lib/account.functions";
import { LAUNCH_TXT } from "@/lib/page-texts";

const KEY = ["admin-deleted-account-files"];

/**
 * Admin → Launch status: files of deleted accounts still in Storage. Lists them first; deleting
 * needs a confirmation and removes only what is listed and still belongs to a deleted account.
 */
export function AdminDeletedFiles() {
  const { lang } = useLang();
  const t = LAUNCH_TXT[lang];
  const list = useServerFn(listDeletedAccountFiles);
  const remove = useServerFn(removeDeletedAccountFiles);
  const queryClient = useQueryClient();
  const [askConfirm, confirmDialog] = useConfirm();
  const [busy, setBusy] = useState(false);
  const q = useQuery({ queryKey: KEY, queryFn: () => list() });

  const removeAll = async () => {
    const files = q.data ?? [];
    if (!files.length) return;
    const answer = await askConfirm({
      title: t.leftoverConfirmTitle,
      description: t.leftoverConfirmBody(files.length),
      confirmLabel: t.leftoverRemove,
      destructive: true,
    });
    if (!answer) return;
    setBusy(true);
    try {
      const result = await remove({ data: { files } });
      if (result.removed.length) toast.success(t.leftoverDone(result.removed.length));
      if (result.failed.length) toast.error(t.leftoverFailed(result.failed.length));
    } catch {
      toast.error(t.leftoverErr);
    } finally {
      setBusy(false);
      await queryClient.invalidateQueries({ queryKey: KEY });
    }
  };

  return (
    <section className="space-y-2" aria-labelledby="leftover-h">
      <h3 id="leftover-h" className="text-lg">
        {t.leftoverTitle}
      </h3>
      <p className="text-sm text-muted-foreground">{t.leftoverIntro}</p>
      {q.isLoading ? (
        <p className="text-sm" aria-busy="true">
          {t.leftoverLoading}
        </p>
      ) : q.isError ? (
        <div role="alert" className="space-y-2">
          <p className="text-sm">{t.leftoverErr}</p>
          <Button variant="outline" size="sm" onClick={() => void q.refetch()}>
            <RefreshCw className="size-4" aria-hidden="true" />
            {t.retry}
          </Button>
        </div>
      ) : !q.data?.length ? (
        <p className="text-sm">{t.leftoverNone}</p>
      ) : (
        <>
          <ul className="space-y-1 text-sm">
            {q.data.map((f) => (
              <li
                key={`${f.bucket}/${f.path}`}
                className="rounded-md border border-border p-2 font-mono text-xs break-all"
              >
                {f.bucket}/{f.path}
              </li>
            ))}
          </ul>
          <Button variant="destructive" size="sm" disabled={busy} onClick={() => void removeAll()}>
            {busy ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 className="size-4" aria-hidden="true" />
            )}
            {t.leftoverRemove}
          </Button>
        </>
      )}
      {confirmDialog}
    </section>
  );
}
