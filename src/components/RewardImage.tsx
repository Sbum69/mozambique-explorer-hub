import { useState } from "react";
import { Copy, Gift } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Reward photo (rewards.image_url) or, without one (or if it fails to load), the gift mark. */
export function RewardImage({
  url,
  alt,
  className,
}: {
  url: string | null | undefined;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!url || failed === url)
    return (
      <div
        aria-hidden="true"
        className={cn(
          "texture-topo flex items-center justify-center rounded-md border border-border bg-muted text-muted-foreground",
          className,
        )}
      >
        <Gift className="size-1/3 max-h-10 max-w-10" />
      </div>
    );
  return (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(url)}
      className={cn("rounded-md border border-border object-cover", className)}
    />
  );
}

/** A code in monospace with a copy button; the label says which code it is. */
export function CopyCodeRow({
  label,
  code,
  copyLabel,
  copiedText,
  failedText,
  help,
  large,
}: {
  label: string;
  code: string;
  copyLabel: string;
  copiedText: string;
  failedText: string;
  help?: string;
  large?: boolean;
}) {
  const copy = async () => {
    try {
      if (!navigator.clipboard) throw new Error("no clipboard");
      await navigator.clipboard.writeText(code);
      toast.success(copiedText);
    } catch {
      toast.error(failedText);
    }
  };
  return (
    <div className="space-y-1">
      <p className="eyebrow text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span
          className={cn(
            "font-mono font-bold tabular-nums tracking-wider break-all select-all",
            large ? "text-2xl" : "text-base",
          )}
        >
          {code}
        </span>
        <Button size="sm" variant="outline" className="gap-1" onClick={() => void copy()}>
          <Copy className="size-4" aria-hidden="true" />
          {copyLabel}
        </Button>
      </div>
      {help && <p className="text-xs text-muted-foreground">{help}</p>}
    </div>
  );
}
