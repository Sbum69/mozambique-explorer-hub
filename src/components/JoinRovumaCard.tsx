import { Link } from "@tanstack/react-router";
import { Store } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useLang } from "@/contexts/LanguageContext";
import { CONTENT_TXT } from "@/lib/page-texts";

/** Empty list with the invitation for local businesses to join. */
export function JoinRovumaCard({ message }: { message: string }) {
  const { lang } = useLang();
  const t = CONTENT_TXT[lang];
  return (
    <Card className="grid gap-4 border-x-0 border-b-0 rounded-none bg-transparent py-6 sm:grid-cols-[auto_1fr_1.2fr] sm:gap-6">
      <Store className="size-7 text-muted-foreground" aria-hidden="true" />
      <p className="text-muted-foreground">{message}</p>
      <div className="max-w-md space-y-2 border-t border-border pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
        <p className="eyebrow text-primary">{lang === "pt" ? "Para negócios" : "For businesses"}</p>
        <h2 className="font-bold text-lg leading-tight">{t.joinTitle}</h2>
        <p className="text-sm">{t.joinBody}</p>
        <Button asChild>
          <Link to="/para-negocios">{t.joinCta}</Link>
        </Button>
      </div>
    </Card>
  );
}
