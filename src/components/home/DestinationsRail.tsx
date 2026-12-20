import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { PhotoCredit } from "@/components/PhotoCredit";
import type { Lang } from "@/contexts/LanguageContext";
import { atlasPoint, formatCoords } from "@/lib/atlas";
import type { Destination } from "@/lib/destinations";

/**
 * Destinations beside the atlas. The count is the real number of public itineraries in the
 * destination's province; zero shows nothing.
 */
export function DestinationsRail({
  atlas,
  lang,
  destinations: all,
  routes,
  loading,
  selectedSlug,
}: {
  atlas: React.ReactNode;
  lang: Lang;
  destinations: Destination[];
  routes: { province: { code: string } | null }[];
  loading: boolean;
  /** Destination chosen in the hero console: shown first, then the others of its province. */
  selectedSlug?: string;
}) {
  const pt = lang === "pt";
  const count = (code: string) => routes.filter((r) => r.province?.code === code).length;
  const chosen = selectedSlug ? all.find((d) => d.slug === selectedSlug) : undefined;
  const destinations = chosen
    ? [
        chosen,
        ...all.filter((d) => d.id !== chosen.id && d.province === chosen.province),
        ...all.filter((d) => d.id !== chosen.id && d.province !== chosen.province),
      ]
    : all;

  return (
    <section
      className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-10 lg:py-14"
      aria-labelledby="home-destinations"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <h2 id="home-destinations" className="flex items-baseline gap-3 text-3xl sm:text-4xl">
          <span className="eyebrow font-medium text-primary" aria-hidden="true">
            01 /
          </span>
          {pt ? "Destinos" : "Destinations"}
        </h2>
        <Link
          to="/map"
          search={chosen ? { destination: chosen.slug } : {}}
          className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary underline-offset-4 hover:underline"
        >
          {pt ? "Ver no mapa" : "See on the map"}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
      {chosen && (
        <p className="mb-4 text-sm text-muted-foreground">
          {pt ? "Escolhido" : "Chosen"} · {chosen.name}
        </p>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(17rem,0.8fr)_2fr] lg:gap-10">
        <div className="order-last lg:order-first">{atlas}</div>
        <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2" aria-busy={loading}>
          {loading && destinations.length === 0
            ? [0, 1, 2, 3].map((i) => (
                <li key={i} className="h-36 rounded-md bg-muted" aria-hidden="true" />
              ))
            : destinations.map((d) => {
                const n = count(d.province);
                const onAtlas = atlasPoint(d.coords[0], d.coords[1]) !== null;
                return (
                  <li key={d.id} className="border-b border-border pb-4">
                    <Link
                      to="/map"
                      search={{ destination: d.slug }}
                      className="group grid items-center gap-4 grid-cols-[34%_1fr] sm:block"
                    >
                      <div className="relative aspect-square overflow-hidden rounded-md sm:aspect-[2/1]">
                        <img
                          src={d.image}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="size-full object-cover"
                        />
                        <PhotoCredit
                          src={d.image}
                          className="max-sm:whitespace-normal max-sm:break-words"
                        />
                      </div>
                      <div className="min-w-0 sm:pt-3">
                        <span className="flex items-center justify-between gap-2 text-lg font-bold leading-tight group-hover:text-primary group-hover:underline">
                          {d.name}
                          <ArrowRight className="size-4 shrink-0 text-primary" aria-hidden="true" />
                        </span>
                        <span className="mt-1 block text-sm text-muted-foreground">
                          {d.region[lang]}
                          {n > 0 && (
                            <>
                              {" "}
                              · {n}{" "}
                              {pt
                                ? n === 1
                                  ? "roteiro"
                                  : "roteiros"
                                : n === 1
                                  ? "itinerary"
                                  : "itineraries"}
                            </>
                          )}
                        </span>
                        {onAtlas && (
                          <span className="mt-1 block font-mono text-xs text-muted-foreground">
                            {formatCoords(d.coords[0], d.coords[1])}
                          </span>
                        )}
                      </div>
                    </Link>
                  </li>
                );
              })}
        </ul>
      </div>
    </section>
  );
}
