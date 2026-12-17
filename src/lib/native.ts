/**
 * Native features of the Rovuma GO app (Capacitor, docs/LOJAS.md). The same web code runs in the
 * browser and inside the app: these helpers use the native plugin only when the page runs in the app
 * and fall back to the web API otherwise. Plugins are imported on demand, so the website bundle does
 * not grow and nothing native loads in the browser.
 *
 * Permissions are asked only when the person taps the action that needs them (location: "where am I",
 * proof check; photos: the file picker, which the app turns into the native camera or gallery).
 */

import { useSyncExternalStore } from "react";

type CapacitorGlobal = { isNativePlatform?: () => boolean; getPlatform?: () => string };

/** True inside the iOS/Android app, false in any browser (and on the server). */
export function isNativeApp(): boolean {
  if (typeof window === "undefined") return false;
  const cap = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
  return cap?.isNativePlatform?.() === true;
}

const noSubscribe = () => () => {};

/**
 * isNativeApp() for rendering: false on the server and during hydration (so the HTML matches), then
 * the real value. Used to hide what the stores do not allow in the app: paying for highlights or
 * plans outside Apple/Google billing (App Store 3.1.1, Google Play Payments policy). The website
 * keeps them.
 */
export function useIsNativeApp(): boolean {
  return useSyncExternalStore(noSubscribe, isNativeApp, () => false);
}

export function nativePlatform(): "ios" | "android" | "web" {
  if (!isNativeApp()) return "web";
  const p = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor?.getPlatform?.();
  return p === "ios" || p === "android" ? p : "web";
}

// ---------------------------------------------------------------- location

export type LocateFailure = "unsupported" | "denied" | "timeout" | "unavailable";
export type LocateResult =
  | { ok: true; lat: number; lng: number; accuracy: number }
  | { ok: false; reason: LocateFailure };

/** Maps a browser GeolocationPositionError code (or a plugin message) to our reasons. */
export function locateFailure(code: number | string | undefined): LocateFailure {
  if (code === 1 || code === "denied") return "denied";
  if (code === 3 || code === "timeout") return "timeout";
  if (typeof code === "string" && /denied|permission/i.test(code)) return "denied";
  if (typeof code === "string" && /time ?out/i.test(code)) return "timeout";
  return "unavailable";
}

/**
 * One high-accuracy position. In the app the native permission dialog (with the PT/EN reason from
 * Info.plist / the system) appears here, on the first tap, never at launch.
 */
export async function locateDevice(timeoutMs = 10000): Promise<LocateResult> {
  if (isNativeApp()) {
    try {
      const { Geolocation } = await import("@capacitor/geolocation");
      let perm = await Geolocation.checkPermissions();
      if (perm.location === "prompt" || perm.location === "prompt-with-rationale") {
        perm = await Geolocation.requestPermissions({ permissions: ["location"] });
      }
      if (perm.location === "denied") return { ok: false, reason: "denied" };
      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: timeoutMs,
        maximumAge: 0,
      });
      return {
        ok: true,
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
      };
    } catch (e) {
      return { ok: false, reason: locateFailure((e as Error)?.message) };
    }
  }
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    return { ok: false, reason: "unsupported" };
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          ok: true,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        }),
      (err) => resolve({ ok: false, reason: locateFailure(err.code) }),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 0 },
    );
  });
}

/** Toast text for a failed locateDevice(); "settings" points at the phone in the app. */
export function locateErrorText(reason: LocateFailure, lang: "pt" | "en"): string {
  const pt = lang === "pt";
  switch (reason) {
    case "unsupported":
      return pt
        ? "Este dispositivo não suporta localização."
        : "This device doesn't support location.";
    case "denied":
      if (isNativeApp()) {
        return pt
          ? "Permissão recusada. Permite a localização do Rovuma GO nas definições do telemóvel."
          : "Permission denied. Allow location for Rovuma GO in your phone settings.";
      }
      return pt
        ? "Permissão recusada. Permite a localização nas definições do browser."
        : "Permission denied. Allow location in your browser settings.";
    case "timeout":
      return pt
        ? "A localização demorou demasiado. Tenta novamente."
        : "Location timed out. Try again.";
    default:
      return pt ? "Localização indisponível." : "Location unavailable.";
  }
}

// ---------------------------------------------------------------- share

export type ShareOutcome = "shared" | "cancelled" | "unsupported" | "failed";

const isCancel = (e: unknown) =>
  (e instanceof DOMException && e.name === "AbortError") ||
  /cancel|abort/i.test(String((e as Error)?.message ?? ""));

/** The system share sheet: native plugin in the app, Web Share API in the browser. */
export async function shareLink(data: { title?: string; text?: string; url?: string }) {
  try {
    if (isNativeApp()) {
      const { Share } = await import("@capacitor/share");
      await Share.share({ ...data, dialogTitle: data.title });
      return "shared" as ShareOutcome;
    }
    if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
      return "unsupported" as ShareOutcome;
    }
    await navigator.share(data);
    return "shared" as ShareOutcome;
  } catch (e) {
    return (isCancel(e) ? "cancelled" : "failed") as ShareOutcome;
  }
}

export function canShareNatively(): boolean {
  return (
    isNativeApp() || (typeof navigator !== "undefined" && typeof navigator.share === "function")
  );
}

// ---------------------------------------------------------------- files

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * In the app, a generated file (itinerary PDF, data export) cannot be "downloaded" by the web view:
 * it is written to the app's cache and handed to the share sheet, where the person keeps it on the
 * phone (Files, Drive, a PDF reader) and can open it without internet. Returns false in the browser,
 * where the caller keeps its normal download.
 */
export async function saveFileInApp(blob: Blob, fileName: string, title?: string) {
  if (!isNativeApp()) return false;
  const { Filesystem, Directory } = await import("@capacitor/filesystem");
  const { Share } = await import("@capacitor/share");
  const safeName = fileName.replace(/[^\w.-]+/g, "-");
  const written = await Filesystem.writeFile({
    path: safeName,
    data: await blobToBase64(blob),
    directory: Directory.Cache,
  });
  try {
    await Share.share({ title: title ?? safeName, files: [written.uri], dialogTitle: title });
  } catch (e) {
    if (!isCancel(e)) throw e;
  }
  return true;
}

// ---------------------------------------------------------------- deep links

/** Hosts whose links open inside the app (App Links / Universal Links, see capacitor.config.ts). */
export const APP_LINK_HOSTS = [
  "exploreekaya.com",
  "www.exploreekaya.com",
  "rovumago.com",
  "www.rovumago.com",
];

/**
 * Where the web view should go for a link opened from outside (email confirmation, password reset,
 * shared itinerary). Null for anything that is not one of our https hosts: those never load in the app.
 */
export function deepLinkTarget(rawUrl: string, currentOrigin: string): string | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || !APP_LINK_HOSTS.includes(url.hostname.toLowerCase()))
    return null;
  const rest = `${url.pathname}${url.search}${url.hash}`;
  // Same site as the page already open: keep the session (localStorage is per origin).
  return url.origin === currentOrigin ? rest : `${url.origin}${rest}`;
}

let shellStarted = false;

/** Once, on the client, inside the app: deep links. No-op in the browser. */
export function startNativeShell(): void {
  if (shellStarted || !isNativeApp()) return;
  shellStarted = true;
  void import("@capacitor/app")
    .then(({ App }) =>
      App.addListener("appUrlOpen", ({ url }) => {
        const target = deepLinkTarget(url, window.location.origin);
        if (target) window.location.assign(target);
      }),
    )
    .catch((e) => console.error("[native] deep links", e));
}
