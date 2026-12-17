import { HERO_AVIF_SRCSET } from "@/components/HeroImage";
import {
  BRAND_NAME,
  BRAND_TAGLINE,
  CANONICAL_ORIGIN,
  LEGACY_BRAND_NAME,
  LEGACY_HOST,
} from "@/lib/brand-domain";
import { MOTION_INIT_SCRIPT } from "@/lib/home-story-motion-gate";

/**
 * Head of the public Home, shared by "/" (canonical) and "/home". Kept apart from the page
 * component so the route's critical chunk stays small.
 */
const TITLE = "Rovuma GO — Explora Moçambique para além da superfície";
const DESCRIPTION =
  "Escolhe destino, dias e tipo de experiência. Rovuma GO recomenda roteiros, atividades e locais únicos em Moçambique.";

/**
 * Structured data for search engines (Organization + WebSite). sameAs stays out until Rovuma GO has
 * social profiles with the same name (docs/SEO.md). brand-domain.ts has no imports, so app-info stays
 * out of this chunk. alternateName keeps the former name (EKAYA) during the transition (docs/REBRAND.md).
 */
const ORIGIN = CANONICAL_ORIGIN;
const ALTERNATE_NAMES = [
  LEGACY_BRAND_NAME,
  "Rovuma GO Explore Mozambique",
  "RovumaGO",
  "Explore EKAYA",
  LEGACY_HOST.replace(".com", ""),
];
const JSON_LD = JSON.stringify([
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${ORIGIN}/#organization`,
    name: BRAND_NAME,
    alternateName: ALTERNATE_NAMES,
    slogan: BRAND_TAGLINE,
    url: ORIGIN,
    logo: `${ORIGIN}/icon-512.png`,
    description: "Turismo comunitário em Moçambique: destinos, roteiros e experiências locais.",
    areaServed: { "@type": "Country", name: "Mozambique" },
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${ORIGIN}/#website`,
    name: BRAND_NAME,
    alternateName: ALTERNATE_NAMES,
    url: ORIGIN,
    inLanguage: ["pt", "en"],
    publisher: { "@id": `${ORIGIN}/#organization` },
  },
]);

export function homeHead() {
  return {
    scripts: [
      // Before the first paint: weak devices and reduced motion get the static story (no shift).
      { children: MOTION_INIT_SCRIPT },
      { type: "application/ld+json", children: JSON_LD },
    ],
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
    // The hero photo is the largest element: start fetching it with the HTML, not after the JS.
    links: [
      {
        rel: "preload",
        as: "image",
        type: "image/avif",
        imageSrcSet: HERO_AVIF_SRCSET,
        imageSizes: "100vw",
        fetchPriority: "high" as const,
      },
    ],
  };
}
