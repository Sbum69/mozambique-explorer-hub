import { Link } from "@tanstack/react-router";

import { PhotoCredit } from "@/components/PhotoCredit";
import type { Lang } from "@/contexts/LanguageContext";
import { atlasPoint, formatCoords } from "@/lib/atlas";
import type { Destination } from "@/lib/destinations";

/**
 * Destinations from the database, in a horizontal rail (CSS scroll snap, no script). The count
 * is the real number of public itineraries in the destination's province; zero shows nothing.
 */
export function DestinationsRail({
  lang,
  destinations,
  routes,
  loading,
}: {
  lang: Lang;
  destinations: Destination[];
  routes: { province: { code: string } | null }[];
  loading: boolean;
}) {
  const pt = lang === "pt";
  const count = (code: string) => routes.filter((r) => r.province?.code === code).length;

  return (
    <section className="pt-14" aria-labelledby="home-destinations">
      <div className="px-4 sm:px-10 max-w-6xl mx-auto flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-muted-foreground">
            {pt ? "01 / Destinos" : "01 / Destinations"}
          </p>
          <h2
            id="home-destinations"
            className="mt-2 font-expanded uppercase text-3xl sm:text-4xl leading-[0.95]"
          >
            {pt ? "Destinos" : "Destinations"}
          </h2>
        </div>
        <Link to="/map" className="eyebrow text-primary underline underline-offset-4">
          {pt ? "Ver no mapa" : "See on the map"}
        </Link>
      </div>
      <ul className="mt-5 flex gap-4 overflow-x-auto snap-x snap-mandatory px-4 sm:px-10 pb-2 max-w-6xl mx-auto [scrollbar-width:thin]">
        {loading && destinations.length === 0
          ? [0, 1, 2].map((i) => (
              <li
                key={i}
                className="snap-start shrink-0 w-60 aspect-[3/4] rounded-lg border border-border bg-muted"
                aria-hidden="true"
              />
            ))
          : destinations.map((d) => {
              const n = count(d.province);
              // Coordinates only when the real ones fall inside Mozambique (missing ones are 0,0).
              const onAtlas = atlasPoint(d.coords[0], d.coords[1]) !== null;
              return (
                <li key={d.id} className="snap-start shrink-0 w-60 sm:w-64">
                  <Link
                    to="/map"
                    className="group relative block aspect-[3/4] overflow-hidden rounded-lg text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <img
                      src={d.card}
                      width={450}
                      height={600}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 size-full object-cover"
                    />
                    {/* Dark veil for legible text (not a colour gradient). */}
                    <span className="absolute inset-0 bg-gradient-to-b from-transparent via-black/20 to-black/80" />
                    <PhotoCredit src={d.image} />
                    <span className="absolute inset-x-4 bottom-8">
                      <span className="eyebrow block text-white/90">
                        {d.region[lang]}
                        {n > 0
                          ? ` · ${n} ${pt ? (n === 1 ? "roteiro" : "roteiros") : n === 1 ? "itinerary" : "itineraries"}`
                          : ""}
                      </span>
                      <span className="mt-1 block font-expanded uppercase text-xl leading-[0.95] break-words">
                        {d.name}
                      </span>
                      {onAtlas && (
                        <span className="mt-2 block font-mono text-xs tabular-nums text-white/85">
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
