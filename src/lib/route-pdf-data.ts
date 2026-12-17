import { creditFor, licenseLabel } from "@/lib/photo-credits";
import type { ItineraryRoute, RouteStop } from "@/lib/routes";
import {
  dayTitle,
  routeCover,
  routeDescription,
  routeSubtitle,
  routeTitle,
  stopTitle,
} from "@/lib/routes";
import { ROUTE_PDF_TXT } from "@/lib/texts/route-pdf";
import { directionsUrls } from "@/lib/visits";

/**
 * Everything the itinerary PDF shows, built only from the route's real data (Bloco G). Pure: no
 * fetches, no PDF library, so it is unit-tested; route-pdf.ts only draws it.
 */
type Lang = "pt" | "en";

/** The user's own bookings that matter here (from fetchMyBookings). */
export interface PdfBooking {
  experienceId: string;
  status: string;
  date: string;
  time: string;
  host: string;
  hostPhone: string | null;
}

export interface PdfStop {
  /** Order across the whole itinerary (1, 2, 3…); null for travel legs. */
  n: number | null;
  kind: RouteStop["kind"];
  kindLabel: string;
  title: string;
  lines: string[];
  /** "Planeado" / "Reserva confirmada…"; only for activities. */
  status: string | null;
  confirmed: boolean;
  coords: [number, number] | null;
  mapUrl: string | null;
}

export interface PdfDay {
  heading: string;
  stops: PdfStop[];
}

export interface RoutePdfData {
  lang: Lang;
  fileName: string;
  cover: {
    title: string;
    subtitle: string | null;
    description: string | null;
    destinations: string[];
    duration: string;
    code: string;
    image: string | null;
    credit: string | null;
  };
  days: PdfDay[];
  scheme: { n: number; title: string; coords: [number, number] }[];
  info: string[];
  routeUrl: string | null;
  exportedAt: string;
  warning: string;
}

export interface RoutePdfOptions {
  lang: Lang;
  bookings?: PdfBooking[];
  /** Public base URL (getAppBaseUrl); the page link goes in only for public approved routes. */
  baseUrl?: string | null;
  supportEmail?: string | null;
  now?: Date;
}

const fmtDate = (d: string | Date, lang: Lang) =>
  new Date(d).toLocaleDateString(lang === "pt" ? "pt-PT" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Maputo",
  });

/** 1500 → "1 500" (same in both languages; plain spaces, which the PDF fonts have). */
const fmtMzn = (v: number) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "roteiro";

export function buildRoutePdfData(route: ItineraryRoute, o: RoutePdfOptions): RoutePdfData {
  const { lang } = o;
  const t = ROUTE_PDF_TXT[lang];
  const now = o.now ?? new Date();
  const title = routeTitle(route, lang);

  // Cover photo: only a bundled, credited photo (the province photo, FOTOS-1).
  const coverSrc = routeCover(route) || null;
  const credit = creditFor(coverSrc);

  const destinations = [
    ...new Set(
      route.days
        .flatMap((d) => d.stops)
        .filter((s) => s.kind !== "travel")
        .map((s) => s.destinationName ?? (s.kind === "destination" ? stopTitle(s, lang) : null))
        .filter((x): x is string => !!x),
    ),
  ];

  let n = 0;
  const scheme: RoutePdfData["scheme"] = [];
  const days: PdfDay[] = [...route.days]
    .sort((a, b) => Number(a.isUnassigned) - Number(b.isUnassigned) || a.dayNumber - b.dayNumber)
    .map((day) => {
      const name = dayTitle(day, lang);
      const heading = day.isUnassigned
        ? (name ?? "")
        : name
          ? `${t.day(day.dayNumber)} · ${name}`
          : t.day(day.dayNumber);
      const stops = [...day.stops]
        .sort((a, b) => a.order - b.order)
        .map((s): PdfStop => {
          const isTravel = s.kind === "travel";
          const num = isTravel ? null : ++n;
          const lines: string[] = [];
          if (isTravel) lines.push(t.travel(s.travelMinutes));
          const desc = lang === "en" ? (s.description.en ?? s.description.pt) : s.description.pt;
          if (desc) lines.push(desc);
          if (s.location) lines.push(`${t.location}: ${s.location}`);
          if (!isTravel) {
            if (s.coords)
              lines.push(`${t.coords}: ${s.coords[0].toFixed(5)}, ${s.coords[1].toFixed(5)}`);
            else lines.push(t.noCoords);
          }
          if (s.pendingValidation) lines.push(t.pending);
          if (s.estimatedDurationMinutes) lines.push(t.estimated(s.estimatedDurationMinutes));
          if (s.kind === "experience" && s.priceMzn && s.priceMzn > 0)
            lines.push(t.price(fmtMzn(s.priceMzn)));
          if (s.kind === "community" && s.isFree) lines.push(t.free);
          if (s.notes) lines.push(`${t.notes}: ${s.notes}`);

          // Bookings: only the user's own, matched by activity. Confirmed beats a pending request.
          let status: string | null = null;
          let confirmed = false;
          if (s.kind === "experience") {
            const mine = (o.bookings ?? []).filter((b) => b.experienceId === s.refId);
            const ok = mine.find((b) => b.status === "confirmed");
            const req = mine.find((b) => b.status === "pending");
            if (ok) {
              confirmed = true;
              status = t.confirmed(
                `${fmtDate(ok.date, lang)}${ok.time ? `, ${ok.time.slice(0, 5)}` : ""}`,
              );
              lines.push(t.host(ok.host));
              if (ok.hostPhone) lines.push(t.hostPhone(ok.hostPhone));
            } else if (req) {
              status = t.requested(fmtDate(req.date, lang));
            } else {
              status = t.planned;
            }
          }

          if (num !== null && s.coords)
            scheme.push({ n: num, title: stopTitle(s, lang), coords: s.coords });
          return {
            n: num,
            kind: s.kind,
            kindLabel: t.kind[s.kind],
            title: stopTitle(s, lang),
            lines,
            status,
            confirmed,
            coords: s.coords,
            mapUrl: s.coords ? directionsUrls(s.coords).google : null,
          };
        });
      return { heading, stops };
    });

  const season = lang === "en" ? (route.bestSeason.en ?? route.bestSeason.pt) : route.bestSeason.pt;
  const notes =
    lang === "en" ? (route.catalogNotes.en ?? route.catalogNotes.pt) : route.catalogNotes.pt;
  const info = [
    `${t.season}: ${season ?? t.toConfirm}`,
    ...(notes ? [`${t.catalogNotes}: ${notes}`] : []),
    ...(o.supportEmail ? [t.support(o.supportEmail)] : []),
  ];

  const isPublicPage =
    route.isPublic && route.reviewStatus === "approved" && route.status === "active";
  const routeUrl = isPublicPage && o.baseUrl ? `${o.baseUrl}/itinerary/${route.id}` : null;

  return {
    lang,
    fileName: `rovumago-${slug(title)}-${route.code.toLowerCase()}.pdf`,
    cover: {
      title,
      subtitle: routeSubtitle(route, lang),
      description: routeDescription(route, lang),
      destinations,
      duration: t.days(route.durationDays),
      code: route.code,
      image: credit ? coverSrc : null,
      credit: credit ? t.photoCredit(credit.author, licenseLabel(credit.license, lang)) : null,
    },
    days,
    scheme,
    info,
    routeUrl,
    exportedAt: t.exportedAt(fmtDate(now, lang)),
    warning: t.warning,
  };
}

/**
 * Fits the stop coordinates into a w×h box (with padding), keeping the aspect ratio of the real
 * distances (longitude scaled by cos(latitude)). North is up.
 */
export function projectScheme(
  points: { n: number; coords: [number, number] }[],
  w: number,
  h: number,
  pad = 14,
): { n: number; x: number; y: number }[] {
  if (!points.length) return [];
  const lat0 = (points.reduce((a, p) => a + p.coords[0], 0) / points.length) * (Math.PI / 180);
  const xs = points.map((p) => p.coords[1] * Math.cos(lat0));
  const ys = points.map((p) => p.coords[0]);
  const [minX, maxX, minY, maxY] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  const spanX = maxX - minX || 1e-6;
  const spanY = maxY - minY || 1e-6;
  const scale = Math.min((w - 2 * pad) / spanX, (h - 2 * pad) / spanY);
  const offX = (w - spanX * scale) / 2;
  const offY = (h - spanY * scale) / 2;
  return points.map((p, i) => ({
    n: p.n,
    x: maxX === minX ? w / 2 : offX + (xs[i] - minX) * scale,
    y: maxY === minY ? h / 2 : h - (offY + (ys[i] - minY) * scale),
  }));
}
