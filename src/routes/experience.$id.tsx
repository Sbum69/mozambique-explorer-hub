import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { experienceMeta, detailHead } from "@/lib/page-meta";
import { useEffect, useState } from "react";
import { Compass, Clock, MapPin, Star, Store, Users, Map as MapIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PhotoCredit } from "@/components/PhotoCredit";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLang } from "@/contexts/LanguageContext";
import { LanguageToggle } from "@/components/LanguageToggle";
import { UserMenu } from "@/components/UserMenu";
import { ThemeToggle } from "@/components/ThemeToggle";
import { fetchExperienceById, type Experience } from "@/lib/experiences";
import { formatPrice } from "@/lib/price";
import { POINT_VALUES } from "@/lib/points";
import { BackButton } from "@/components/BackButton";

export const Route = createFileRoute("/experience/$id")({
  // Name and description read on the server (the page itself still renders in the browser).
  ssr: "data-only",
  loader: ({ params }) => experienceMeta(params.id),
  head: ({ loaderData }) =>
    detailHead(loaderData, {
      title: "Experiência — EKAYA",
      description: "Detalhes de uma atividade comercial em Moçambique e reserva.",
    }),
  component: ExperienceDetailPage,
});

function ExperienceDetailPage() {
  const { id } = Route.useParams();
  const { lang } = useLang();
  const pt = lang === "pt";
  const navigate = useNavigate();
  const router = useRouter();
  const [exp, setExp] = useState<Experience | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    setExp(null);
    fetchExperienceById(id)
      .then((e) => active && setExp(e))
      .catch(() => active && setError(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 bg-background/90 backdrop-blur border-b">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center gap-2">
          <BackButton fallback="/experiences" showLabel />
          <span className="font-bold flex-1 truncate">{pt ? "Experiência" : "Experience"}</span>
          <ThemeToggle />
          <LanguageToggle />
          <UserMenu />
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-4 py-6">
        {loading ? (
          <div className="h-72 rounded-lg bg-muted animate-pulse" aria-busy="true" />
        ) : error ? (
          <Card className="p-6 text-center text-destructive">
            {pt ? "Não foi possível carregar a experiência." : "Could not load the experience."}
          </Card>
        ) : !exp ? (
          <Card className="texture-topo p-8 text-center space-y-3 border border-border shadow-none">
            <Compass className="size-10 mx-auto text-primary" aria-hidden="true" />
            <p>
              {pt
                ? "Experiência não encontrada ou indisponível."
                : "Experience not found or unavailable."}
            </p>
            <Button variant="outline" asChild>
              <Link to="/experiences">{pt ? "Ver experiências" : "Browse experiences"}</Link>
            </Button>
          </Card>
        ) : (
          <Card className="overflow-hidden border border-border shadow-none">
            <div className="relative h-56 sm:h-72 bg-muted border-b border-border">
              {exp.image && (
                <>
                  <img
                    src={exp.image}
                    alt={exp.title[lang]}
                    className="w-full h-full object-cover"
                  />
                  <PhotoCredit src={exp.image} />
                </>
              )}
            </div>
            <div className="p-5 space-y-5">
              <div>
                <p className="eyebrow text-primary">
                  {[exp.province, pt ? "Atividade local" : "Local activity"]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <h1 className="mt-2 text-2xl font-bold">{exp.title[lang]}</h1>
              </div>
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-px overflow-hidden rounded-lg border border-border bg-border">
                {exp.location && (
                  <div className="bg-card p-3">
                    <dt className="eyebrow text-muted-foreground flex items-center gap-1">
                      <MapPin className="size-3" aria-hidden="true" />
                      {pt ? "Local" : "Location"}
                    </dt>
                    <dd className="mt-1 font-mono text-sm">{exp.location}</dd>
                  </div>
                )}
                <div className="bg-card p-3">
                  <dt className="eyebrow text-muted-foreground flex items-center gap-1">
                    <Clock className="size-3" aria-hidden="true" />
                    {pt ? "Duração" : "Duration"}
                  </dt>
                  <dd className="mt-1 font-mono tabular-nums text-sm">{exp.durationHours}h</dd>
                </div>
                {exp.capacity != null && (
                  <div className="bg-card p-3">
                    <dt className="eyebrow text-muted-foreground flex items-center gap-1">
                      <Users className="size-3" aria-hidden="true" />
                      {pt ? "Capacidade" : "Capacity"}
                    </dt>
                    <dd className="mt-1 font-mono tabular-nums text-sm">{exp.capacity}</dd>
                  </div>
                )}
                <div className="bg-card p-3">
                  <dt className="eyebrow text-muted-foreground">{pt ? "Preço" : "Price"}</dt>
                  <dd className="mt-1 font-mono tabular-nums text-sm font-semibold text-primary">
                    {formatPrice(exp.priceMzn, lang)}{" "}
                    <span className="font-normal text-muted-foreground">
                      {pt ? "por pessoa" : "per person"}
                    </span>
                  </dd>
                </div>
              </dl>
              {exp.host && (
                <Link to="/business/$id" params={{ id: exp.businessId }}>
                  <Badge variant="outline" className="gap-1 cursor-pointer font-mono">
                    <Store className="size-3" aria-hidden="true" />
                    {exp.host}
                  </Badge>
                </Link>
              )}
              {exp.description[lang] && (
                <p className="text-muted-foreground whitespace-pre-line">{exp.description[lang]}</p>
              )}
              <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-border">
                <span className="rounded-sm bg-warning px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-warning-foreground">
                  +{POINT_VALUES.booking_completed} XP {pt ? "ao concluir" : "on completion"}
                </span>
                <div className="flex-1" />
                {exp.destinationId && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      if (exp.destinationId)
                        void navigate({ to: "/map", search: { destination: exp.destinationId } });
                    }}
                  >
                    <MapIcon className="size-4 mr-1" />
                    {pt ? "Ver no mapa" : "View on map"}
                  </Button>
                )}
                <Button onClick={() => navigate({ to: "/experiences", search: { book: exp.id } })}>
                  {pt ? "Reservar" : "Book"}
                </Button>
              </div>
            </div>
          </Card>
        )}
      </main>
    </div>
  );
}
