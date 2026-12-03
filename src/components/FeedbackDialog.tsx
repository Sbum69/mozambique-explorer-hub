import { useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { Loader2, MessageSquareText, Star } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { FEEDBACK_MAX, FEEDBACK_MIN, feedbackErrorKey, submitFeedback } from "@/lib/feedback";
import { FEEDBACK_TXT } from "@/lib/page-texts";
import { cn } from "@/lib/utils";

const RATINGS = [0, 1, 2, 3, 4, 5] as const;

/** "Give feedback" link plus its dialog: 0–5 stars and a justification, saved with the account. */
export function FeedbackButton({ className }: { className?: string }) {
  const { lang } = useLang();
  const t = FEEDBACK_TXT[lang];
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {t.open}
      </button>
      {open && <FeedbackDialog open={open} onOpenChange={setOpen} />}
    </>
  );
}

function FeedbackDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { lang } = useLang();
  const t = FEEDBACK_TXT[lang];
  const { user, isGuest } = useAuth();
  const { pathname } = useLocation();
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const signedIn = !!user && !isGuest;
  const length = comment.trim().length;
  const canSend = rating !== null && length >= FEEDBACK_MIN && length <= FEEDBACK_MAX && !sending;

  const send = async () => {
    if (rating === null) return setError(t.errors.rating);
    if (length < FEEDBACK_MIN) return setError(t.errors.comment);
    setSending(true);
    setError(null);
    try {
      await submitFeedback({ rating, comment: comment.trim(), page: pathname, lang });
      toast.success(t.thanks);
      onOpenChange(false);
    } catch (e) {
      setError(t.errors[feedbackErrorKey(e instanceof Error ? e.message : "")]);
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquareText className="size-5 text-primary" aria-hidden="true" />
            {signedIn ? t.title : t.signInTitle}
          </DialogTitle>
          <DialogDescription>{signedIn ? t.intro : t.signInText}</DialogDescription>
        </DialogHeader>

        {!signedIn ? (
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {t.cancel}
            </Button>
            <Button asChild>
              <Link to="/login" onClick={() => onOpenChange(false)}>
                {t.signIn}
              </Link>
            </Button>
          </DialogFooter>
        ) : (
          <form
            className="flex flex-col gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <fieldset className="flex flex-col gap-2">
              <legend className="eyebrow mb-2 text-muted-foreground">{t.ratingLabel}</legend>
              <div role="radiogroup" aria-label={t.ratingLabel} className="flex items-center gap-1">
                {RATINGS.map((n) => {
                  const checked = rating === n;
                  const filled = rating !== null && n > 0 && n <= rating;
                  return (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={checked}
                      aria-label={t.stars(n)}
                      onClick={() => {
                        setRating(n);
                        setError(null);
                      }}
                      className={cn(
                        "grid size-11 place-content-center rounded-sm border text-foreground hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        checked ? "border-primary" : "border-transparent",
                      )}
                    >
                      {n === 0 ? (
                        <span className="font-mono text-sm font-bold tabular-nums">0</span>
                      ) : (
                        <Star
                          className={cn(
                            "size-6",
                            filled ? "fill-primary text-primary" : "text-muted-foreground",
                          )}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
                <span className="eyebrow ml-2 tabular-nums text-foreground" aria-live="polite">
                  {rating !== null ? t.selected(rating) : ""}
                </span>
              </div>
            </fieldset>

            <div className="flex flex-col gap-2">
              <label htmlFor="feedback-comment" className="text-sm font-semibold">
                {t.commentLabel}
              </label>
              <Textarea
                id="feedback-comment"
                value={comment}
                onChange={(e) => {
                  setComment(e.target.value.slice(0, FEEDBACK_MAX));
                  setError(null);
                }}
                rows={5}
                maxLength={FEEDBACK_MAX}
                required
                aria-describedby="feedback-hint"
              />
              <p
                id="feedback-hint"
                className="flex justify-between gap-2 text-xs text-muted-foreground"
              >
                <span>{t.commentHint}</span>
                <span className="font-mono tabular-nums">{t.counter(comment.length)}</span>
              </p>
            </div>

            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                {t.cancel}
              </Button>
              <Button type="submit" disabled={!canSend}>
                {sending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                {sending ? t.sending : t.send}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
