import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import config, { APP_URL } from "../../capacitor.config";
import {
  appleAppSiteAssociation,
  assetLinks,
  parseFingerprints,
  wellKnownResponse,
} from "./app-links";
import { CANONICAL_ORIGIN } from "./app-info";
import {
  APP_LINK_HOSTS,
  deepLinkTarget,
  isNativeApp,
  locateErrorText,
  locateFailure,
  nativePlatform,
  useIsNativeApp,
} from "./native";

const g = globalThis as unknown as { window?: unknown };

afterEach(() => {
  delete g.window;
});

describe("Capacitor config", () => {
  it("loads the canonical site and uses the reserved app id", () => {
    expect(APP_URL).toBe(CANONICAL_ORIGIN);
    expect(config.server?.url).toBe(CANONICAL_ORIGIN);
    expect(config.appId).toBe("com.rovumago.app");
    expect(config.webDir).toBe("mobile/www");
    expect(config.server?.errorPath).toBe("offline.html");
  });

  it("keeps only our hosts inside the app", () => {
    for (const host of config.server?.allowNavigation ?? []) {
      expect(APP_LINK_HOSTS).toContain(host);
    }
  });

  it("declares the same link hosts in Android and iOS", () => {
    const manifest = readFileSync("android/app/src/main/AndroidManifest.xml", "utf8");
    const entitlements = readFileSync("ios/App/App/App.entitlements", "utf8");
    for (const host of ["rovumago.com", "www.rovumago.com"]) {
      expect(manifest).toContain(`android:host="${host}"`);
      expect(entitlements).toContain(`applinks:${host}`);
    }
    // The former domain only redirects: it is not an app link any more.
    expect(manifest).not.toContain("exploreekaya");
    expect(entitlements).not.toContain("exploreekaya");
  });

  it("has every iOS permission text in PT and EN", () => {
    const keys = [
      "NSCameraUsageDescription",
      "NSLocationWhenInUseUsageDescription",
      "NSPhotoLibraryUsageDescription",
    ];
    const plist = readFileSync("ios/App/App/Info.plist", "utf8");
    for (const lang of ["en", "pt"]) {
      const strings = readFileSync(`ios/App/App/${lang}.lproj/InfoPlist.strings`, "utf8");
      for (const k of keys) {
        expect(plist).toContain(`<key>${k}</key>`);
        expect(strings).toMatch(new RegExp(`"${k}" = ".{40,}";`));
      }
    }
  });

  it("asks for no camera or storage permission on Android", () => {
    const manifest = readFileSync("android/app/src/main/AndroidManifest.xml", "utf8");
    expect(manifest).not.toMatch(
      /permission\.(CAMERA|READ_EXTERNAL_STORAGE|WRITE_EXTERNAL_STORAGE)/,
    );
    expect(manifest).toContain('android:allowBackup="false"');
  });
});

describe("native detection", () => {
  it("is false on the server and in a browser", () => {
    expect(isNativeApp()).toBe(false);
    g.window = {};
    expect(isNativeApp()).toBe(false);
    expect(nativePlatform()).toBe("web");
  });

  it("is true inside the app", () => {
    g.window = { Capacitor: { isNativePlatform: () => true, getPlatform: () => "android" } };
    expect(isNativeApp()).toBe(true);
    expect(nativePlatform()).toBe("android");
  });
});

describe("deep links", () => {
  const origin = "https://rovumago.com";

  it("keeps the session on the same site (relative target)", () => {
    expect(
      deepLinkTarget("https://rovumago.com/auth/callback?type=signup#access_token=x", origin),
    ).toBe("/auth/callback?type=signup#access_token=x");
  });

  it("opens the other brand host by full URL", () => {
    expect(deepLinkTarget("https://www.rovumago.com/itinerary/abc", origin)).toBe(
      "https://www.rovumago.com/itinerary/abc",
    );
  });

  it("refuses other hosts, http and custom schemes", () => {
    expect(deepLinkTarget("https://evil.example/auth/callback", origin)).toBeNull();
    expect(deepLinkTarget("http://rovumago.com/", origin)).toBeNull();
    expect(deepLinkTarget("https://exploreekaya.com/", origin)).toBeNull();
    expect(deepLinkTarget("javascript:alert(1)", origin)).toBeNull();
    expect(deepLinkTarget("not a url", origin)).toBeNull();
  });
});

describe("location errors", () => {
  it("maps browser codes and plugin messages", () => {
    expect(locateFailure(1)).toBe("denied");
    expect(locateFailure(3)).toBe("timeout");
    expect(locateFailure(2)).toBe("unavailable");
    expect(locateFailure("Location permission was denied")).toBe("denied");
    expect(locateFailure("Timeout expired")).toBe("timeout");
  });

  it("points at the phone settings in the app and at the browser elsewhere", () => {
    expect(locateErrorText("denied", "pt")).toMatch(/browser/);
    g.window = { Capacitor: { isNativePlatform: () => true } };
    expect(locateErrorText("denied", "pt")).toMatch(/telemóvel/);
    expect(locateErrorText("denied", "en")).toMatch(/phone settings/);
  });
});

describe("well-known app link files", () => {
  const fp = Array.from({ length: 32 }, (_, i) => i.toString(16).padStart(2, "0")).join(":");

  it("answer 404 until the secrets are set", async () => {
    expect(assetLinks(undefined)).toBeNull();
    expect(assetLinks("not-a-fingerprint")).toBeNull();
    expect(appleAppSiteAssociation("")).toBeNull();
    expect(appleAppSiteAssociation("short")).toBeNull();
    expect(wellKnownResponse(null).status).toBe(404);
  });

  it("build assetlinks.json from the Play signing fingerprints", async () => {
    expect(parseFingerprints(` ${fp} , bad`)).toEqual([fp.toUpperCase()]);
    const res = wellKnownResponse(assetLinks(fp));
    expect(res.headers.get("content-type")).toBe("application/json");
    const body = await res.json();
    expect(body[0].target).toEqual({
      namespace: "android_app",
      package_name: "com.rovumago.app",
      sha256_cert_fingerprints: [fp.toUpperCase()],
    });
  });

  it("build the apple-app-site-association without server endpoints", () => {
    const body = appleAppSiteAssociation("abcde12345");
    expect(body?.applinks.details[0].appIDs).toEqual(["ABCDE12345.com.rovumago.app"]);
    expect(body?.applinks.details[0].components).toEqual([
      { "/": "/api/*", exclude: true },
      { "/": "/lovable/*", exclude: true },
      { "/": "*" },
    ]);
  });
});

describe("paid business features in the app (App Store 3.1.1, Google Play Payments)", () => {
  it("renders the website version on the server, even if the page later runs in the app", () => {
    g.window = { Capacitor: { isNativePlatform: () => true } };
    function Probe() {
      return createElement("span", null, useIsNativeApp() ? "app" : "web");
    }
    expect(renderToString(createElement(Probe))).toBe("<span>web</span>");
  });

  it("hides the highlight request, plans and highlight payments behind the hook", () => {
    const uses = (file: string) => readFileSync(file, "utf8").includes("useIsNativeApp()");
    for (const file of [
      "src/components/BusinessManagement.tsx",
      "src/components/AppSidebarPanel.tsx",
      "src/routes/para-negocios.tsx",
      "src/routes/precos-e-reembolsos.tsx",
    ]) {
      expect(uses(file), file).toBe(true);
    }
  });
});
