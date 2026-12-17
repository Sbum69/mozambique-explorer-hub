import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";

import { BackButton } from "@/components/BackButton";
import { LanguageToggle } from "@/components/LanguageToggle";
import { LegalFooterLinks } from "@/components/LegalFooterLinks";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { useLang } from "@/contexts/LanguageContext";
import { SUPPORT_EMAIL } from "@/lib/app-info";
import { ACCOUNT_DELETION_TXT } from "@/lib/page-texts";

// Literals in the head (first-load bundle); same text as ACCOUNT_DELETION_TXT.pt.
const META_TITLE = "Apagar a conta";
const META_DESCRIPTION = "Como apagar a tua conta e os teus dados, o que é apagado e o que fica.";

export const Route = createFileRoute("/apagar-conta")({
  head: () => ({
    meta: [
      { title: META_TITLE },
      { name: "description", content: META_DESCRIPTION },
      { property: "og:title", content: META_TITLE },
      { property: "og:description", content: META_DESCRIPTION },
      { property: "og:type", content: "website" },
    ],
  }),
  component: AccountDeletionPage,
});

/**
 * Public page about account deletion: the web link Google Play requires (Data safety) and the
 * address given to App Store review. The deletion itself is in Settings (delete_my_account).
 */
function AccountDeletionPage() {
  const { lang } = useLang();
  const t = ACCOUNT_DELETION_TXT[lang];
  useEffect(() => {
    document.title = t.metaTitle;
  }, [t]);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1">
            <BackButton fallback="/" />
            <h1 className="min-w-0 truncate font-expanded uppercase text-base sm:text-lg ml-1">
              {t.title}
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <LanguageToggle />
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-8">
        <p className="text-foreground">{t.intro}</p>

        <section aria-labelledby="del-how" className="space-y-3">
          <h2 id="del-how" className="eyebrow text-muted-foreground">
            {t.howTitle}
          </h2>
          <ol className="list-decimal pl-5 space-y-1">
            {t.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <Button asChild variant="outline" size="sm">
            <Link to="/settings">{t.openSettings}</Link>
          </Button>
        </section>

        <section aria-labelledby="del-noaccess" className="space-y-2">
          <h2 id="del-noaccess" className="eyebrow text-muted-foreground">
            {t.noAccessTitle}
          </h2>
          <p>
            {t.noAccess(SUPPORT_EMAIL)}{" "}
            <a className="underline underline-offset-2" href={`mailto:${SUPPORT_EMAIL}`}>
              {SUPPORT_EMAIL}
            </a>
          </p>
        </section>

        <section aria-labelledby="del-blocked" className="space-y-2">
          <h2 id="del-blocked" className="eyebrow text-muted-foreground">
            {t.blockedTitle}
          </h2>
          <p>{t.blocked}</p>
        </section>

        <section aria-labelledby="del-what" className="space-y-2">
          <h2 id="del-what" className="eyebrow text-muted-foreground">
            {t.whatTitle}
          </h2>
          <p>{t.deleted}</p>
          <p>{t.anonymised}</p>
          <p>{t.files}</p>
        </section>

        <section aria-labelledby="del-kept" className="space-y-2">
          <h2 id="del-kept" className="eyebrow text-muted-foreground">
            {t.keptTitle}
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            {t.kept.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <p>
            <Link to="/privacy" className="underline underline-offset-2">
              {t.privacy}
            </Link>
          </p>
        </section>
      </main>
      <footer className="border-t border-border">
        <div className="max-w-3xl mx-auto px-4 py-6">
          <LegalFooterLinks />
        </div>
      </footer>
    </div>
  );
}
