import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { PhotoCredit } from "@/components/PhotoCredit";
import type { Lang } from "@/contexts/LanguageContext";
import { atlasPoint, formatCoords } from "@/lib/atlas";
import type { Destination } from "@/lib/destinations";

/**
 * Destinations from the database, as a grid: the first one large (two rows), the rest smaller,
 * in the order of the list. The count is the real number of public itineraries in the
 * destination's province; zero shows nothing.
 */
export function DestinationsRail({
  lang,
  destinations: all,
  routes,
  loading,
  selectedSlug,
}: {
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
      className="mx-auto flex max-w-6xl flex-col gap-10 px-4 pt-20 pb-16 sm:px-10 lg:pt-28"
      aria-labelledby="home-destinations"
    >
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-col gap-3">
          <p className="eyebrow text-primary">
            {pt ? "01 / Destinos" : "01 / Destinations"}
            {chosen ? ` · ${pt ? "Escolhido" : "Chosen"}: ${chosen.name}` : ""}
          </p>
          <h2 id="home-destinations" className="text-4xl sm:text-5xl lg:text-6xl">
            {pt ? "Destinos" : "Destinations"}
          </h2>
        </div>
        <Link
          to="/map"
          search={chosen ? { destination: chosen.slug } : {}}
          className="inline-flex min-h-11 items-center gap-2 font-medium text-primary underline-offset-4 hover:underline"
        >
          {pt ? "Ver no mapa" : "See on the map"}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
      <ul className="grid auto-rows-[15rem] gap-4 sm:auto-rows-[17.5rem] sm:grid-cols-2 lg:grid-cols-3">
        {loading && destinations.length === 0
          ? [0, 1, 2].map((i) => (
              <li
                key={i}
                className={`rounded-lg border border-border bg-muted ${i === 0 ? "sm:row-span-2" : ""}`}
                aria-hidden="true"
              />
            ))
          : destinations.map((d, i) => {
              const n = count(d.province);
              const big = i === 0;
              // Coordinates only when the real ones fall inside Mozambique (missing ones are 0,0).
              const onAtlas = atlasPoint(d.coords[0], d.coords[1]) !== null;
              const routesLabel =
                n > 0
                  ? ` · ${n} ${pt ? (n === 1 ? "roteiro" : "roteiros") : n === 1 ? "itinerary" : "itineraries"}`
                  : "";
              return (
                <li key={d.id} className={big ? "sm:row-span-2" : undefined}>
                  <Link
                    to="/map"
                    search={{ destination: d.slug }}
                    className="group relative block size-full overflow-hidden rounded-lg border border-border text-white transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <img
                      src={d.image}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 size-full object-cover"
                    />
                    {/* Credit at the top: the caption veil takes the bottom of the card. */}
                    <PhotoCredit src={d.image} className="top-1.5 bottom-auto" />
                    {/* Caption on a solid dark veil (not a colour gradient). */}
                    <span
                      className={`absolute inset-x-0 bottom-0 flex flex-col gap-1.5 bg-black/75 ${
                        big ? "p-6" : "p-4"
                      }`}
                    >
                      <span className="eyebrow block text-white/85 tabular-nums">
                        {d.region[lang]}
                        {routesLabel}
                        {big && onAtlas ? ` · ${formatCoords(d.coords[0], d.coords[1])}` : ""}
                      </span>
                      <span
                        className={`font-expanded block break-words uppercase leading-[0.95] ${
                          big ? "text-3xl sm:text-4xl" : "text-xl sm:text-2xl"
                        }`}
                      >
                        {d.name}
                      </span>
                      {!big && onAtlas && (
                        <span className="block font-mono text-xs tabular-nums text-white/80">
                          {formatCoords(d.coords[0], d.coords[1])}
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
      </ul>
    </section>
  );
}
