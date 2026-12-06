import { useState } from "react";
import { Copy, Gift } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useLang } from "@/contexts/LanguageContext";
import { REWARD_MEDIA_TXT } from "@/lib/page-texts";
import { cn } from "@/lib/utils";

/**
 * "Foto: <business>" on a reward photo. The business sends the photo and confirms it may use it,
 * so the credit is the business (see /creditos). Same look as PhotoCredit: over the photo, light
 * text on a dark veil in both themes; `inline` puts it in the text flow instead (small thumbnails).
 */
export function RewardPhotoCredit({
  business,
  inline,
  className,
}: {
  business: string;
  inline?: boolean;
  className?: string;
}) {
  const { lang } = useLang();
  const text = `${REWARD_MEDIA_TXT[lang].creditPrefix}: ${business}`;
  return (
    <span
      title={text}
      className={cn(
        inline
          ? "block truncate font-mono text-[10px] leading-tight text-muted-foreground"
          : "pointer-events-none absolute bottom-1.5 right-1.5 z-10 max-w-[calc(100%-0.75rem)] truncate rounded-sm bg-black/65 px-1.5 py-0.5 font-mono text-[10px] leading-tight text-white",
        className,
      )}
    >
      {text}
    </span>
  );
}

/** Reward photo (rewards.image_url) or, without one (or if it fails to load), the gift mark. */
export function RewardImage({
  url,
  alt,
  className,
  credit,
}: {
  url: string | null | undefined;
  alt: string;
  className?: string;
  /** Business name: shows "Foto: <name>" over the photo (only when there is a photo). */
  credit?: string | null;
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
  const img = (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(url)}
      className={cn(
        "rounded-md border border-border object-cover",
        credit ? "size-full" : className,
      )}
    />
  );
  if (!credit) return img;
  return (
    <div className={cn("relative", className)}>
      {img}
      <RewardPhotoCredit business={credit} />
    </div>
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
