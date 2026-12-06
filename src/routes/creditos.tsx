import { Suspense, lazy } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";

import { LanguageToggle } from "@/components/LanguageToggle";
import { ThemeToggle } from "@/components/ThemeToggle";
import { UserMenu } from "@/components/UserMenu";
import { useLang } from "@/contexts/LanguageContext";
import { PHOTOS_TXT } from "@/lib/page-texts";
import { ALL_PHOTOS, licenseLabel } from "@/lib/photo-credits";
import { SUPPORT_EMAIL } from "@/lib/app-info";
import { BackButton } from "@/components/BackButton";

// Attributions and the licence list load after the photos, in their own chunk.
const OpenSourceCredits = lazy(() =>
  import("@/components/OpenSourceCredits").then((m) => ({ default: m.OpenSourceCredits })),
);

export const Route = createFileRoute("/creditos")({
  head: () => ({
    meta: [
      { title: "Créditos das fotografias — EKAYA" },
      {
        name: "description",
        content: "Autor, licença e origem de todas as fotografias usadas no EKAYA.",
      },
    ],
  }),
  component: CreditsPage,
});

function CreditsPage() {
  const { lang } = useLang();
  const t = PHOTOS_TXT[lang];
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1">
            <BackButton fallback="auto" />
            <h1 className="min-w-0 truncate font-expanded uppercase text-base sm:text-lg ml-1">
              {t.creditsTitle}
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <LanguageToggle />
            <UserMenu />
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <div className="space-y-1">
          <p className="eyebrow text-primary">
            EKAYA · {lang === "pt" ? "Fotografias" : "Photographs"}
          </p>
          <p className="max-w-prose text-muted-foreground">{t.creditsIntro}</p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {ALL_PHOTOS.map((p) => (
            <li key={p.id} className="overflow-hidden rounded-lg border border-border bg-card">
              <img
                src={p.thumb ?? p.src}
                alt={p.shows[lang]}
                loading="lazy"
                decoding="async"
                className="aspect-[16/9] w-full object-cover"
              />
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 border-t border-border px-4 py-2 text-sm [&>dd]:border-b [&>dd]:border-border [&>dd]:py-1.5 [&>dd:last-of-type]:border-0 [&>dt]:eyebrow [&>dt]:border-b [&>dt]:border-border [&>dt]:py-1.5 [&>dt:last-of-type]:border-0">
                <dt className="text-muted-foreground">{t.shows}</dt>
                <dd className="min-w-0">{p.shows[lang]}</dd>
                <dt className="text-muted-foreground">{t.author}</dt>
                <dd className="min-w-0">{p.author}</dd>
                <dt className="text-muted-foreground">{t.license}</dt>
                <dd className="min-w-0">
                  {p.licenseUrl ? (
                    <a
                      href={p.licenseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary underline-offset-4 hover:underline"
                    >
                      {licenseLabel(p.license, lang)}
                    </a>
                  ) : (
                    licenseLabel(p.license, lang)
                  )}
                </dd>
                <dt className="text-muted-foreground">{t.source}</dt>
                <dd className="min-w-0">
                  <a
                    href={p.source}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
                  >
                    {t.sourceLink}
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                </dd>
              </dl>
            </li>
          ))}
        </ul>
        <p className="max-w-prose text-sm text-muted-foreground">{t.noPhoto}</p>
        <section
          aria-labelledby="business-photos-title"
          className="space-y-1 border-t border-border pt-6"
        >
          <h2 id="business-photos-title" className="font-expanded uppercase text-base">
            {t.businessPhotosTitle}
          </h2>
          <p className="max-w-prose text-sm text-muted-foreground">
            {t.businessPhotosBody(SUPPORT_EMAIL)}
          </p>
        </section>
        <Suspense fallback={null}>
          <OpenSourceCredits />
        </Suspense>
      </main>
    </div>
  );
}
