import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useConfirm } from "@/components/ConfirmDialog";
import { useLang } from "@/contexts/LanguageContext";
import { isUnavailable } from "@/lib/business-proof";
import {
  addRewardCodes,
  codesRoom,
  countCodes,
  deleteRewardCode,
  fetchRewardCodes,
  parseRewardCodes,
  rewardCodesErrorText,
} from "@/lib/reward-codes";
import { REWARD_CODES_TXT } from "@/lib/page-texts";

/** "Códigos" section of one reward: add (textarea or .csv/.txt), counts, delete free codes. */
export function RewardCodesPanel({ rewardId }: { rewardId: string }) {
  const { lang } = useLang();
  const t = REWARD_CODES_TXT[lang];
  const qc = useQueryClient();
  const [confirm, confirmDialog] = useConfirm();
  const fileRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const key = ["reward-codes", rewardId];
  const q = useQuery({ queryKey: key, queryFn: () => fetchRewardCodes(rewardId), retry: false });

  const codes = useMemo(() => q.data ?? [], [q.data]);
  const parsed = useMemo(
    () =>
      parseRewardCodes(
        text,
        codes.map((c) => c.code),
      ),
    [text, codes],
  );
  const { free, assigned } = countCodes(codes);
  const room = codesRoom(codes.length);

  // Table missing (migration not applied): hide the section instead of breaking the reward.
  if (q.isError && isUnavailable({ message: (q.error as Error).message })) return null;

  const refresh = () => qc.invalidateQueries({ queryKey: key });

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      if (file.size > 512 * 1024) throw new Error("too big");
      const content = await file.text();
      setText((prev) => (prev.trim() ? `${prev.trimEnd()}\n${content}` : content));
    } catch {
      setError(t.fileError);
    }
  };

  const add = async () => {
    setError(null);
    if (!parsed.codes.length) {
      setError(t.nothingToAdd);
      return;
    }
    if (parsed.codes.length > room) {
      setError(t.errors.overLimit(room));
      return;
    }
    setAdding(true);
    try {
      const n = await addRewardCodes(rewardId, parsed.codes);
      toast.success(t.added(n));
      setText("");
      await refresh();
    } catch (err) {
      setError(rewardCodesErrorText(err instanceof Error ? err.message : "", lang));
    } finally {
      setAdding(false);
    }
  };

  const remove = async (id: string, code: string) => {
    const ok = await confirm({
      title: t.removeTitle,
      description: t.removeBody(code),
      confirmLabel: t.remove,
      destructive: true,
    });
    if (!ok) return;
    setError(null);
    setBusy(id);
    try {
      await deleteRewardCode(id);
      toast.success(t.removed);
      await refresh();
    } catch (err) {
      setError(rewardCodesErrorText(err instanceof Error ? err.message : "", lang));
    } finally {
      setBusy(null);
    }
  };

  const textareaId = `codes-${rewardId}`;
  const summary = [
    parsed.codes.length ? t.preview(parsed.codes.length) : null,
    parsed.duplicates ? t.skippedDuplicates(parsed.duplicates) : null,
    parsed.existing ? t.skippedExisting(parsed.existing) : null,
    parsed.invalid.length ? t.invalidLength(parsed.invalid.length) : null,
  ].filter(Boolean);

  return (
    <div className="mt-3 w-full space-y-3 rounded-md border border-border p-3">
      {confirmDialog}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="flex items-center gap-2 text-sm font-semibold">
          <KeyRound className="size-4" aria-hidden="true" />
          {t.title}
        </h4>
        {q.isSuccess && (
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {t.counts(free, assigned)}
          </p>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{t.intro}</p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="grid gap-1">
        <Label htmlFor={textareaId}>{t.textareaLabel}</Label>
        <Textarea
          id={textareaId}
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="font-mono uppercase"
          aria-describedby={`${textareaId}-hint ${textareaId}-summary`}
          spellCheck={false}
          autoCapitalize="characters"
        />
        <p id={`${textareaId}-hint`} className="text-xs text-muted-foreground">
          {t.importHint}
        </p>
        <p id={`${textareaId}-summary`} className="text-xs" aria-live="polite">
          {summary.join(" · ")}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <input
          ref={fileRef}
          type="file"
          accept=".csv,.txt,text/csv,text/plain"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => void onFile(e)}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="gap-1"
          onClick={() => fileRef.current?.click()}
        >
          <Upload className="size-4" aria-hidden="true" />
          {t.importFile}
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={adding || !parsed.codes.length}
          aria-busy={adding}
          onClick={() => void add()}
        >
          {adding ? t.adding : t.add}
        </Button>
      </div>

      {q.isPending ? (
        <p className="text-xs" aria-busy="true">
          {t.loading}
        </p>
      ) : q.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {rewardCodesErrorText((q.error as Error).message, lang)}
        </p>
      ) : !codes.length ? (
        <p className="text-xs text-muted-foreground">{t.empty}</p>
      ) : (
        <ul className="max-h-64 divide-y divide-border overflow-y-auto rounded-md border border-border">
          {codes.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-2 px-2 py-1.5">
              <span className="min-w-0 break-all font-mono text-sm">{c.code}</span>
              <span className="flex shrink-0 items-center gap-2">
                <Badge variant={c.assigned ? "secondary" : "outline"}>
                  {c.assigned ? t.assigned : t.free}
                </Badge>
                {!c.assigned && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="gap-1"
                    disabled={busy === c.id}
                    aria-busy={busy === c.id}
                    aria-label={`${t.remove}: ${c.code}`}
                    onClick={() => void remove(c.id, c.code)}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                    {t.remove}
                  </Button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
