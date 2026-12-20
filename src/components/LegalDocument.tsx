import { BackButton } from "@/components/BackButton";
import { FileWarning } from "lucide-react";

import { Card } from "@/components/ui/card";
import { LanguageToggle } from "@/components/LanguageToggle";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useLang } from "@/contexts/LanguageContext";
import { privacyDoc } from "@/lib/legal/privacy";
import { termsDoc } from "@/lib/legal/terms";
import { LEGAL_VERSIONS } from "@/lib/legal/versions";
import { LEGAL_TXT } from "@/lib/page-texts";

/** Terms of Use / Privacy Policy page: draft notice, version, contents and the sections. */
export function LegalDocument({ kind }: { kind: "terms" | "privacy" }) {
  const { lang } = useLang();
  const t = LEGAL_TXT[lang];
  const doc = kind === "terms" ? termsDoc(lang) : privacyDoc(lang);
  const version = LEGAL_VERSIONS[kind];
  const date = new Date(`${version}T12:00:00`).toLocaleDateString(
    lang === "pt" ? "pt-PT" : "en-GB",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
    },
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1">
            <BackButton fallback="auto" />
            <div className="ml-1 min-w-0">
              <p className="eyebrow text-muted-foreground">Rovuma GO · LEGAL</p>
              <h1 className="truncate font-bold text-base sm:text-lg leading-tight">{doc.title}</h1>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <LanguageToggle />
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-8 leading-relaxed">
        <Card
          role="note"
          className="p-4 flex items-start gap-3 rounded-lg border-attention bg-card shadow-none"
        >
          <FileWarning className="size-5 shrink-0 text-attention mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold">{t.draft}</p>
            <p className="text-sm text-muted-foreground mt-1">{t.draftBody}</p>
          </div>
        </Card>

        <p className="eyebrow text-muted-foreground">{t.version(date)}</p>

        <nav
          aria-labelledby="legal-contents"
          className="rounded-lg border border-border bg-card p-4"
        >
          <h2 id="legal-contents" className="eyebrow mb-2 font-normal text-muted-foreground">
            {t.contents}
          </h2>
          <ol className="grid gap-x-6 text-sm sm:grid-cols-2">
            {doc.sections.map((s) => (
              <li key={s.id} className="border-b border-border">
                <a
                  href={`#${s.id}`}
                  className="inline-flex min-h-11 items-center py-1 text-primary underline-offset-4 hover:underline"
                >
                  {s.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {doc.sections.map((s) => (
          <section
            key={s.id}
            id={s.id}
            aria-labelledby={`${s.id}-h`}
            className="scroll-mt-4 space-y-3 border-t border-border pt-6"
          >
            <h2 id={`${s.id}-h`} className="text-lg">
              {s.heading}
            </h2>
            {s.blocks.map((b, i) =>
              typeof b === "object" && "table" in b ? (
                <div key={i} className="overflow-x-auto rounded-lg border border-border">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-muted">
                      <tr>
                        {b.table[0].map((h) => (
                          <th key={h} scope="col" className="eyebrow p-2 font-normal">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {b.table.slice(1).map((row) => (
                        <tr key={row[0]} className="border-t border-border align-top">
                          {row.map((cell, j) =>
                            j === 0 ? (
                              <th key={j} scope="row" className="p-2 font-medium">
                                {cell}
                              </th>
                            ) : (
                              <td key={j} className="p-2">
                                {cell}
                              </td>
                            ),
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : Array.isArray(b) ? (
                <ul key={i} className="list-disc pl-5 space-y-1.5 text-sm leading-relaxed">
                  {b.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p key={i} className="text-sm leading-relaxed">
                  {b}
                </p>
              ),
            )}
          </section>
        ))}
      </main>
    </div>
  );
}
