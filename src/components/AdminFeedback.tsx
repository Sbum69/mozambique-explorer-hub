import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useLang } from "@/contexts/LanguageContext";
import { fetchAllFeedback, summariseFeedback } from "@/lib/feedback";
import { FEEDBACK_TXT } from "@/lib/page-texts";
import { cn } from "@/lib/utils";

/** Admin → Platform feedback: average, count per star and the latest entries (author not shown). */
export function AdminFeedback() {
  const { lang } = useLang();
  const t = FEEDBACK_TXT[lang];
  const a = t.admin;
  const [filter, setFilter] = useState<number | "all">("all");
  const q = useQuery({ queryKey: ["admin-platform-feedback"], queryFn: () => fetchAllFeedback() });
  const items = q.data ?? [];
  const { counts, total, average } = summariseFeedback(items);
  const shown = filter === "all" ? items : items.filter((f) => f.rating === filter);
  const dateFmt = new Intl.DateTimeFormat(lang === "pt" ? "pt-PT" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  if (q.isLoading)
    return (
      <p aria-busy="true" className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        {lang === "pt" ? "A carregar…" : "Loading…"}
      </p>
    );
  if (q.isError)
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="alert" className="text-sm text-destructive">
          {a.error}
        </p>
        <Button variant="outline" size="sm" onClick={() => void q.refetch()}>
          {a.retry}
        </Button>
      </div>
    );

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">{a.anonymous}</p>

      {/* Summary */}
      <div className="grid gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-[12rem_1fr]">
        <div className="flex flex-col gap-1 bg-card p-4">
          <span className="eyebrow text-muted-foreground">{a.average}</span>
          <span className="font-mono text-3xl font-bold tabular-nums">
            {average === null ? "—" : average.toFixed(1)}
            <span className="text-base text-muted-foreground"> / 5</span>
          </span>
          <span className="text-sm text-muted-foreground">{a.total(total)}</span>
        </div>
        <ul className="flex flex-col gap-1.5 bg-card p-4">
          {[5, 4, 3, 2, 1, 0].map((n) => (
            <li key={n} className="flex items-center gap-3 text-sm">
              <span className="w-16 shrink-0 font-mono tabular-nums">{t.stars(n)}</span>
              <span className="h-2 flex-1 rounded-sm bg-muted" aria-hidden="true">
                <span
                  className="block h-full rounded-sm bg-primary"
                  style={{ width: total ? `${(counts[n] / total) * 100}%` : "0%" }}
                />
              </span>
              <span className="w-8 text-right font-mono tabular-nums">{counts[n]}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Filter */}
      <div role="group" aria-label={a.filter} className="flex flex-wrap gap-2">
        {(["all", 5, 4, 3, 2, 1, 0] as const).map((v) => (
          <Button
            key={v}
            size="sm"
            variant={filter === v ? "default" : "outline"}
            aria-pressed={filter === v}
            onClick={() => setFilter(v)}
          >
            {v === "all" ? a.all : t.stars(v)}
          </Button>
        ))}
      </div>

      {/* List */}
      {shown.length === 0 ? (
        <p className="text-sm text-muted-foreground">{a.none}</p>
      ) : (
        <ul className="divide-y divide-border rounded-md border border-border">
          {shown.map((f) => (
            <li key={f.id} className="flex flex-col gap-2 p-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="flex items-center gap-0.5" aria-label={t.selected(f.rating)}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={cn(
                        "size-4",
                        n <= f.rating ? "fill-primary text-primary" : "text-muted-foreground",
                      )}
                      aria-hidden="true"
                    />
                  ))}
                </span>
                <span className="font-mono text-xs tabular-nums">{t.selected(f.rating)}</span>
                <span className="eyebrow text-muted-foreground">
                  {dateFmt.format(new Date(f.createdAt))} · {f.lang.toUpperCase()}
                  {f.page ? ` · ${a.page} ${f.page}` : ""}
                </span>
              </div>
              <p className="whitespace-pre-line break-words text-sm">{f.comment}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
