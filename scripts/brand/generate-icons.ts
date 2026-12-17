/**
 * Rovuma GO: builds the web icons from the designer's PNGs in brand/source/ (there is no vector yet).
 * Run with `bun scripts/brand/generate-icons.ts` after the source files change; the results are
 * committed. Uses sharp, already installed with the build toolchain (not a direct dependency).
 *
 * Outputs (public/):
 *   favicon.ico (16, 32, 48), icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png,
 *   brand/mark-192.webp (header and footer), og-image.png (1200×630), email-logo.png (400 px wide).
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const root = join(import.meta.dir, "..", "..");
const src = (f: string) => join(root, "brand", "source", f);
const out = (f: string) => join(root, "public", f);

/** Background of the light lockup file (slightly lighter than the app sand). */
const SAND = { r: 0xf6, g: 0xf0, b: 0xe4, alpha: 1 };
const MARK = src("icon-transparent-753.png");

/** ICO file holding PNG images (supported by every current browser). */
function ico(pngs: { size: number; data: Buffer }[]): Buffer {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  const dir = Buffer.alloc(16 * pngs.length);
  let offset = 6 + dir.length;
  pngs.forEach(({ size, data }, i) => {
    const e = i * 16;
    dir.writeUInt8(size >= 256 ? 0 : size, e);
    dir.writeUInt8(size >= 256 ? 0 : size, e + 1);
    dir.writeUInt8(0, e + 2);
    dir.writeUInt8(0, e + 3);
    dir.writeUInt16LE(1, e + 4);
    dir.writeUInt16LE(32, e + 6);
    dir.writeUInt32LE(data.length, e + 8);
    dir.writeUInt32LE(offset, e + 12);
    offset += data.length;
  });
  return Buffer.concat([header, dir, ...pngs.map((p) => p.data)]);
}

const png = (size: number, file = MARK) =>
  sharp(file)
    .resize(size, size, { kernel: "lanczos3" })
    .png({ compressionLevel: 9, palette: true, quality: 92 })
    .toBuffer();

const favicon = await Promise.all(
  [16, 32, 48].map(async (size) => ({ size, data: await png(size) })),
);
writeFileSync(out("favicon.ico"), ico(favicon));

writeFileSync(out("icon-192.png"), await png(192, src("icon-pwa-192.png")));
writeFileSync(out("icon-512.png"), await png(512));
writeFileSync(out("icon-maskable-512.png"), await png(512, src("icon-pwa-maskable-512.png")));
writeFileSync(out("apple-touch-icon.png"), await png(180, src("apple-touch-180.png")));

await sharp(MARK)
  .resize(192, 192, { kernel: "lanczos3" })
  .webp({ quality: 88, alphaQuality: 90 })
  .toFile(out("brand/mark-192.webp"));

// Open Graph: the light lockup (logo + name + subtitle) on sand, trimmed and centred.
const lockup = await sharp(src("logo-light-1920x1080.png")).trim({ threshold: 12 }).toBuffer();
const og = await sharp(lockup).resize(1060, 500, { fit: "inside", kernel: "lanczos3" }).toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 4, background: SAND } })
  .composite([{ input: og, gravity: "centre" }])
  .flatten({ background: SAND })
  .png({ compressionLevel: 9, palette: true, quality: 90 })
  .toFile(out("og-image.png"));

// Email header: the same lockup, 400 px wide (shown at 200 px), on white like the email card.
await sharp(lockup)
  .resize(400, null, { kernel: "lanczos3" })
  .png({ compressionLevel: 9, palette: true, quality: 90 })
  .toFile(out("email-logo.png"));

const meta = await sharp(out("email-logo.png")).metadata();
console.log(`email-logo.png ${meta.width}×${meta.height}`);
