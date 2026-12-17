/**
 * App icons and launch screens for the Capacitor projects (android/, ios/), from the brand PNGs in
 * brand/source (no SVG exists: the mark is 753 px, enough for every size below; the iOS 1024 icon comes
 * from icon-ios-1024.png, already at full size).
 *
 *   bun scripts/brand/generate-native-assets.ts
 *
 * Writes over the Capacitor template images. Run again after changing brand/source.
 */
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const SRC = "brand/source";
const SAND = { r: 0xf4, g: 0xee, b: 0xe2, alpha: 1 };
const ANDROID_RES = "android/app/src/main/res";
const IOS_ASSETS = "ios/App/App/Assets.xcassets";

const MARK = join(SRC, "icon-transparent-753.png");
const ICON_FULL = join(SRC, "icon-ios-1024.png"); // opaque, sand background, rounded by the OS

async function write(path: string, buf: Buffer) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, buf);
  console.log(path, buf.length);
}

const png = (s: sharp.Sharp) =>
  s.png({ compressionLevel: 9, palette: true, quality: 92 }).toBuffer();

/** The mark centred on a sand canvas, `scale` of the shorter side. */
async function markOn(width: number, height: number, scale: number, background = SAND) {
  const size = Math.round(Math.min(width, height) * scale);
  const mark = await sharp(MARK).resize(size, size, { fit: "contain" }).toBuffer();
  return sharp({ create: { width, height, channels: 4, background } }).composite([
    { input: mark, gravity: "center" },
  ]);
}

async function android() {
  const densities: [string, number][] = [
    ["mdpi", 1],
    ["hdpi", 1.5],
    ["xhdpi", 2],
    ["xxhdpi", 3],
    ["xxxhdpi", 4],
  ];
  for (const [d, k] of densities) {
    const legacy = Math.round(48 * k);
    await write(
      `${ANDROID_RES}/mipmap-${d}/ic_launcher.png`,
      await png(sharp(ICON_FULL).resize(legacy, legacy)),
    );
    const circle = Buffer.from(
      `<svg width="${legacy}" height="${legacy}"><circle cx="${legacy / 2}" cy="${legacy / 2}" r="${legacy / 2}"/></svg>`,
    );
    await write(
      `${ANDROID_RES}/mipmap-${d}/ic_launcher_round.png`,
      await png(
        sharp(await sharp(ICON_FULL).resize(legacy, legacy).toBuffer()).composite([
          { input: circle, blend: "dest-in" },
        ]),
      ),
    );
    // Adaptive icon: 108 dp layer, the launcher may crop to the inner 72 dp circle; mark at 60 %.
    const fg = Math.round(108 * k);
    await write(
      `${ANDROID_RES}/mipmap-${d}/ic_launcher_foreground.png`,
      await png(await markOn(fg, fg, 0.6, { r: 0, g: 0, b: 0, alpha: 0 })),
    );
  }
  await write(
    `${ANDROID_RES}/values/ic_launcher_background.xml`,
    Buffer.from(
      `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#F4EEE2</color>\n</resources>\n`,
    ),
  );

  // Launch images (Android < 12; from 12 the system shows the launcher icon on windowSplashScreenBackground).
  const port: [string, number, number][] = [
    ["mdpi", 320, 480],
    ["hdpi", 480, 800],
    ["xhdpi", 720, 1280],
    ["xxhdpi", 960, 1600],
    ["xxxhdpi", 1280, 1920],
  ];
  for (const [d, w, h] of port) {
    await write(
      `${ANDROID_RES}/drawable-port-${d}/splash.png`,
      await png(await markOn(w, h, 0.36)),
    );
    await write(
      `${ANDROID_RES}/drawable-land-${d}/splash.png`,
      await png(await markOn(h, w, 0.36)),
    );
  }
  await write(`${ANDROID_RES}/drawable/splash.png`, await png(await markOn(480, 320, 0.36)));
}

async function ios() {
  // App Store icon: 1024, opaque (Apple rejects alpha).
  await write(
    `${IOS_ASSETS}/AppIcon.appiconset/AppIcon-512@2x.png`,
    await sharp(ICON_FULL)
      .resize(1024, 1024)
      .flatten({ background: SAND })
      .removeAlpha()
      .png()
      .toBuffer(),
  );
  const splash = await png(await markOn(2732, 2732, 0.22));
  for (const name of ["splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"]) {
    await write(`${IOS_ASSETS}/Splash.imageset/${name}`, splash);
  }
}

await android();
await ios();
