import { describe, expect, it } from "vitest";

import { buildRoutePdfData, projectScheme } from "./route-pdf-data";
import type { ItineraryRoute, RouteStop } from "./routes";

const stop = (
  o: Partial<RouteStop> & Pick<RouteStop, "id" | "order" | "kind" | "title">,
): RouteStop => ({
  refId: o.id,
  titleEn: null,
  slug: null,
  description: { pt: null, en: null },
  location: null,
  isFree: null,
  notes: null,
  estimatedDurationMinutes: null,
  coords: null,
  image: "",
  priceMzn: null,
  durationHours: null,
  destinationName: null,
  pendingValidation: false,
  communityCandidate: false,
  source: null,
  travelMinutes: null,
  ...o,
});

const route = (o: Partial<ItineraryRoute> = {}): ItineraryRoute => ({
  id: "r1",
  ownerId: "u1",
  ownerName: null,
  title: "Maputo Cultural",
  titleEn: "Cultural Maputo",
  subtitle: { pt: "A capital", en: "The capital" },
  description: null,
  descriptionEn: null,
  interests: [],
  intensity: null,
  reviewStatus: "approved",
  rejectionReason: null,
  submittedAt: null,
  sourceRouteId: null,
  provinceId: "p1",
  province: null,
  provinces: [],
  bestSeason: { pt: null, en: null },
  code: "EK-MAP002",
  durationDays: 2,
  coverImage: null,
  isPublic: true,
  isCurated: true,
  requiresValidation: false,
  catalogNotes: { pt: null, en: null },
  communityCandidates: [],
  status: "active",
  createdAt: "2026-01-01",
  days: [
    {
      id: "d2",
      dayNumber: 2,
      title: "Baixa",
      titleEn: null,
      description: null,
      isUnassigned: false,
      stops: [
        stop({
          id: "e1",
          order: 1,
          kind: "experience",
          title: "Passeio",
          priceMzn: 1500,
          coords: [-25.97, 32.57],
        }),
      ],
    },
    {
      id: "d1",
      dayNumber: 1,
      title: null,
      titleEn: null,
      description: null,
      isUnassigned: false,
      stops: [
        stop({ id: "s2", order: 2, kind: "travel", title: "Ida", travelMinutes: null }),
        stop({
          id: "s1",
          order: 1,
          kind: "destination",
          title: "Fortaleza",
          coords: [-25.9733, 32.5711],
          estimatedDurationMinutes: 90,
        }),
        stop({ id: "s3", order: 3, kind: "custom", title: "Mercado", pendingValidation: true }),
      ],
    },
  ],
  ...o,
});

const now = new Date("2026-11-28T10:00:00Z");

describe("itinerary PDF data (only real data)", () => {
  it("orders days and stops, numbers only stops (not travel) and keeps their real data", () => {
    const d = buildRoutePdfData(route(), { lang: "pt", now });
    expect(d.days.map((x) => x.heading)).toEqual(["Dia 1", "Dia 2 · Baixa"]);
    expect(d.days[0].stops.map((s) => [s.n, s.title])).toEqual([
      [1, "Fortaleza"],
      [null, "Ida"],
      [2, "Mercado"],
    ]);
    expect(d.days[0].stops[0].lines).toContain("Duração estimada: 1 h 30 min");
    expect(d.days[0].stops[1].lines).toContain("Deslocação: tempo a confirmar");
    expect(d.days[0].stops[2].lines).toEqual(
      expect.arrayContaining([
        "Sem coordenadas (local por validar)",
        "Local por validar no terreno",
      ]),
    );
    expect(d.days[1].stops[0].lines).toContain("Preço no catálogo: 1 500 MZN por pessoa");
  });

  it("the sketch uses only stops with coordinates, with a map link from directionsUrls", () => {
    const d = buildRoutePdfData(route(), { lang: "pt", now });
    expect(d.scheme.map((p) => p.n)).toEqual([1, 3]);
    expect(d.days[0].stops[0].mapUrl).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=-25.9733,32.5711",
    );
    expect(d.days[0].stops[2].mapUrl).toBeNull();
  });

  it("tells planned activities from confirmed bookings (own bookings only)", () => {
    const planned = buildRoutePdfData(route(), { lang: "pt", now });
    expect(planned.days[1].stops[0].status).toBe("Planeado");
    const booked = buildRoutePdfData(route(), {
      lang: "en",
      now,
      bookings: [
        {
          experienceId: "e1",
          status: "cancelled",
          date: "2026-12-01",
          time: "09:00:00",
          host: "X",
          hostPhone: null,
        },
        {
          experienceId: "e1",
          status: "confirmed",
          date: "2026-12-02",
          time: "09:30:00",
          host: "Loja",
          hostPhone: "+258 84 000 0000",
        },
      ],
    });
    const s = booked.days[1].stops[0];
    expect(s.confirmed).toBe(true);
    expect(s.status).toBe("Confirmed booking: 2 December 2026, 09:30");
    expect(s.lines).toEqual(
      expect.arrayContaining(["Business: Loja", "Business contact: +258 84 000 0000"]),
    );
  });

  it("never invents: unknown season says 'to be confirmed', no photo without a credit", () => {
    const d = buildRoutePdfData(route(), { lang: "en", now, supportEmail: "apoio@example.org" });
    expect(d.info[0]).toBe("Recommended season: to be confirmed");
    expect(d.info).toContain("Rovuma GO support: apoio@example.org");
    expect(d.cover.image).toBeNull();
    expect(d.cover.credit).toBeNull();
    expect(d.cover.title).toBe("Cultural Maputo");
    expect(d.exportedAt).toBe("Exported on 28 November 2026.");
    expect(d.warning).toMatch(/not an offline map/);
  });

  it("adds the page link only for public approved routes", () => {
    expect(
      buildRoutePdfData(route(), { lang: "pt", now, baseUrl: "https://ekaya.co.mz" }).routeUrl,
    ).toBe("https://ekaya.co.mz/itinerary/r1");
    expect(
      buildRoutePdfData(route({ isPublic: false }), {
        lang: "pt",
        now,
        baseUrl: "https://ekaya.co.mz",
      }).routeUrl,
    ).toBeNull();
  });

  it("file name is safe and carries the code", () => {
    expect(buildRoutePdfData(route(), { lang: "pt", now }).fileName).toBe(
      "rovumago-maputo-cultural-ek-map002.pdf",
    );
  });

  it("projects coordinates north-up inside the box", () => {
    const pts = projectScheme(
      [
        { n: 1, coords: [-25, 32] },
        { n: 2, coords: [-24, 33] },
      ],
      100,
      100,
      10,
    );
    expect(pts[1].y).toBeLessThan(pts[0].y); // further north = higher on the page
    expect(pts[1].x).toBeGreaterThan(pts[0].x);
    for (const p of pts) {
      expect(p.x).toBeGreaterThanOrEqual(10);
      expect(p.x).toBeLessThanOrEqual(90);
    }
    expect(projectScheme([{ n: 1, coords: [-25, 32] }], 100, 50)).toEqual([{ n: 1, x: 50, y: 25 }]);
  });
});

describe("itinerary PDF look", () => {
  it("uses the light-theme tokens of styles.css", async () => {
    const { PDF_COLORS } = await import("./route-pdf");
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("src/styles.css", "utf8");
    const root = css.slice(css.indexOf(":root {"), css.indexOf("}", css.indexOf(":root {")));
    const token = (name: string) =>
      root.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, "i"))?.[1];
    expect(PDF_COLORS.foreground).toBe(token("foreground"));
    expect(PDF_COLORS.muted).toBe(token("muted-foreground"));
    expect(PDF_COLORS.border).toBe(token("border"));
    expect(PDF_COLORS.primary).toBe(token("primary"));
    expect(PDF_COLORS.accent).toBe(token("accent"));
    expect(PDF_COLORS.success).toBe(token("success"));
  });
});
