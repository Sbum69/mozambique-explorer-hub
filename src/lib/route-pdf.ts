/**
 * Draws the itinerary PDF from RoutePdfData (Bloco G). Loaded only when the user exports
 * (dynamic import from RouteExportButton), so jsPDF and the QR code library never weigh on the
 * route's JavaScript. No map tiles and no weather: the sketch is drawn from the coordinates.
 *
 * Libraries: jspdf (MIT), qrcode-generator (MIT). Standard PDF fonts (Helvetica, WinAnsi):
 * Portuguese accents are covered.
 */
import { projectScheme, type RoutePdfData } from "@/lib/route-pdf-data";
import { ROUTE_PDF_TXT } from "@/lib/texts/route-pdf";

/** Light-theme tokens of src/styles.css (:root), so the PDF follows the app's look. */
export const PDF_COLORS = {
  foreground: "#0b1512",
  muted: "#4a5650",
  border: "#d6cab3",
  primary: "#0e4b3b",
  primaryForeground: "#f4eee2",
  accent: "#eae1d0",
  success: "#1d6b52",
} as const;

const PAGE_W = 210;
const PAGE_H = 297;
const M = 16; // margin, mm
const CONTENT_W = PAGE_W - 2 * M;

/** Image (same origin, bundled) → JPEG/PNG data URL, cropped to w:h. null if it can't load. */
async function imageData(
  src: string,
  ratio: number | null,
  type: "image/jpeg" | "image/png",
): Promise<{ data: string; w: number; h: number } | null> {
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    await img.decode();
    const sw = img.naturalWidth;
    const sh = img.naturalHeight;
    let cw = sw;
    let ch = sh;
    if (ratio) {
      if (sw / sh > ratio) cw = sh * ratio;
      else ch = sw / ratio;
    }
    const scale = Math.min(1, 1400 / cw);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(cw * scale);
    canvas.height = Math.round(ch * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, canvas.width, canvas.height);
    return { data: canvas.toDataURL(type, 0.82), w: canvas.width, h: canvas.height };
  } catch {
    return null;
  }
}

export async function renderRoutePdf(d: RoutePdfData): Promise<Blob> {
  const [{ jsPDF }, qrMod] = await Promise.all([import("jspdf"), import("qrcode-generator")]);
  const qrcode = qrMod.default;
  const t = ROUTE_PDF_TXT[d.lang];
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  doc.setProperties({ title: `Rovuma GO · ${d.cover.title}`, creator: "Rovuma GO" });
  doc.setLanguage(d.lang === "pt" ? "pt" : "en-GB");

  const color = (hex: string) => doc.setTextColor(hex);
  const font = (size: number, style: "normal" | "bold" = "normal") => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
  };
  let y = M;
  const ensure = (h: number) => {
    if (y + h > PAGE_H - M - 8) {
      doc.addPage();
      y = M;
    }
  };
  const para = (
    text: string,
    size = 10,
    opts: { color?: string; bold?: boolean; x?: number; w?: number } = {},
  ) => {
    font(size, opts.bold ? "bold" : "normal");
    color(opts.color ?? PDF_COLORS.foreground);
    const lines = doc.splitTextToSize(text, opts.w ?? CONTENT_W) as string[];
    const lh = size * 0.42;
    for (const line of lines) {
      ensure(lh);
      doc.text(line, opts.x ?? M, y + lh * 0.8);
      y += lh;
    }
    y += 1;
  };
  const heading = (text: string) => {
    ensure(14);
    y += 3;
    font(15, "bold");
    color(PDF_COLORS.foreground);
    doc.text(text, M, y + 5);
    y += 8;
    doc.setDrawColor(PDF_COLORS.primary);
    doc.setLineWidth(0.6);
    doc.line(M, y, M + 24, y);
    y += 5;
  };
  /** Vector QR code (crisp at any zoom), size in mm. */
  const qr = (text: string, x: number, top: number, size: number) => {
    const q = qrcode(0, "M");
    q.addData(text);
    q.make();
    const n = q.getModuleCount();
    const cell = size / n;
    doc.setFillColor(PDF_COLORS.foreground);
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++)
        if (q.isDark(r, c)) doc.rect(x + c * cell, top + r * cell, cell, cell, "F");
  };

  // ---------- Cover ----------
  const logo = await imageData("/email-logo.png", null, "image/png");
  if (logo) {
    const h = 10;
    doc.addImage(logo.data, "PNG", M, y, (logo.w / logo.h) * h, h);
  } else {
    font(16, "bold");
    color(PDF_COLORS.primary);
    doc.text("Rovuma GO", M, y + 7);
  }
  y += 18;
  font(24, "bold");
  color(PDF_COLORS.foreground);
  for (const line of doc.splitTextToSize(d.cover.title, CONTENT_W) as string[]) {
    doc.text(line, M, y + 8);
    y += 10;
  }
  if (d.cover.subtitle) para(d.cover.subtitle, 12, { color: PDF_COLORS.muted });
  y += 2;

  if (d.cover.image) {
    const img = await imageData(d.cover.image, 16 / 9, "image/jpeg");
    if (img) {
      const h = CONTENT_W * (9 / 16);
      doc.addImage(img.data, "JPEG", M, y, CONTENT_W, h);
      y += h + 2;
      if (d.cover.credit) para(d.cover.credit, 8, { color: PDF_COLORS.muted });
    }
  }
  y += 2;
  const facts: [string, string][] = [
    [t.duration, d.cover.duration],
    [t.code, d.cover.code],
    ...(d.cover.destinations.length
      ? ([[t.destinations, d.cover.destinations.join(", ")]] as [string, string][])
      : []),
  ];
  for (const [k, v] of facts) {
    font(10, "bold");
    color(PDF_COLORS.muted);
    doc.text(k.toUpperCase(), M, y + 4);
    y += 5;
    para(v, 11);
  }
  if (d.cover.description) {
    y += 2;
    para(d.cover.description, 10);
  }

  // ---------- Plan ----------
  doc.addPage();
  y = M;
  heading(t.plan);
  const QR = 18;
  for (const day of d.days) {
    ensure(16);
    doc.setFillColor(PDF_COLORS.accent);
    doc.rect(M, y, CONTENT_W, 8, "F");
    font(11, "bold");
    color(PDF_COLORS.foreground);
    doc.text(day.heading, M + 3, y + 5.5);
    y += 11;
    for (const s of day.stops) {
      ensure(s.mapUrl ? QR + 6 : 14);
      const top = y;
      const textW = CONTENT_W - 10 - (s.mapUrl ? QR + 4 : 0);
      if (s.n !== null) {
        doc.setFillColor(PDF_COLORS.primary);
        doc.circle(M + 3.5, y + 3.2, 3.2, "F");
        font(8, "bold");
        color(PDF_COLORS.primaryForeground);
        doc.text(String(s.n), M + 3.5, y + 4.3, { align: "center" });
      }
      font(8);
      color(PDF_COLORS.muted);
      doc.text(s.kindLabel.toUpperCase(), M + 10, y + 2.5);
      y += 3.5;
      para(s.title, 11, { bold: true, x: M + 10, w: textW });
      if (s.status)
        para(s.status, 9, {
          bold: true,
          x: M + 10,
          w: textW,
          color: s.confirmed ? PDF_COLORS.success : PDF_COLORS.muted,
        });
      for (const line of s.lines) para(line, 9, { x: M + 10, w: textW });
      if (s.mapUrl) {
        qr(s.mapUrl, PAGE_W - M - QR, top, QR);
        font(7);
        color(PDF_COLORS.primary);
        doc.textWithLink(t.openMap, PAGE_W - M - QR, top + QR + 3, { url: s.mapUrl });
        y = Math.max(y, top + QR + 5);
      }
      doc.setDrawColor(PDF_COLORS.border);
      doc.setLineWidth(0.2);
      doc.line(M + 10, y + 1, PAGE_W - M, y + 1);
      y += 4;
    }
  }

  // ---------- Sketch ----------
  doc.addPage();
  y = M;
  heading(t.scheme);
  para(t.schemeNote, 9, { color: PDF_COLORS.muted });
  if (!d.scheme.length) {
    para(t.schemeEmpty, 10);
  } else {
    const boxH = 120;
    const pts = projectScheme(d.scheme, CONTENT_W, boxH);
    doc.setDrawColor(PDF_COLORS.border);
    doc.setLineWidth(0.3);
    doc.roundedRect(M, y, CONTENT_W, boxH, 2, 2, "S");
    doc.setDrawColor(PDF_COLORS.primary);
    doc.setLineWidth(0.7);
    doc.setLineDashPattern([1.5, 1.2], 0);
    for (let i = 1; i < pts.length; i++)
      doc.line(M + pts[i - 1].x, y + pts[i - 1].y, M + pts[i].x, y + pts[i].y);
    doc.setLineDashPattern([], 0);
    for (const p of pts) {
      doc.setFillColor(PDF_COLORS.primary);
      doc.circle(M + p.x, y + p.y, 3.4, "F");
      font(8, "bold");
      color(PDF_COLORS.primaryForeground);
      doc.text(String(p.n), M + p.x, y + p.y + 1.1, { align: "center" });
    }
    font(8, "bold");
    color(PDF_COLORS.muted);
    doc.text("N", M + CONTENT_W - 6, y + 7);
    y += boxH + 5;
    for (const p of d.scheme) {
      para(`${p.n}. ${p.title} — ${p.coords[0].toFixed(5)}, ${p.coords[1].toFixed(5)}`, 9);
    }
  }

  // ---------- Useful information ----------
  heading(t.info);
  for (const line of d.info) para(line, 10);
  if (d.routeUrl) {
    ensure(32);
    y += 2;
    const top = y;
    qr(d.routeUrl, M, top, 22);
    font(9, "bold");
    color(PDF_COLORS.foreground);
    doc.text(t.routePage, M + 26, top + 6);
    font(9);
    color(PDF_COLORS.primary);
    doc.textWithLink(d.routeUrl, M + 26, top + 11, { url: d.routeUrl });
    y = top + 26;
  }
  y += 2;
  para(d.exportedAt, 9, { color: PDF_COLORS.muted });
  para(d.warning, 9, { bold: true });

  // ---------- Footer ----------
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    font(8);
    color(PDF_COLORS.muted);
    doc.text(`Rovuma GO · ${d.cover.title}`, M, PAGE_H - 8);
    doc.text(t.page(i, total), PAGE_W - M, PAGE_H - 8, { align: "right" });
  }
  return doc.output("blob");
}
