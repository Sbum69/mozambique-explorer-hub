/**
 * Navigation audit (read-only): as guest, tourist and business, opens every page, clicks the main
 * internal links (<a href="/…">, never buttons that submit), goes back with the browser and with
 * BackButton, and checks for 404, blank screens, wrong redirects and console errors.
 * Usage: bun scripts/qa/navigation.ts [--roles=guest,tourist,business] [--links=4]
 * Output: table in the console and qa-output/navigation/report.md. Exit 1 if any FAIL.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import type { BrowserContext, Page } from "playwright";

import { BASE, credentialsFor, launch, newContext, outDir, type Role } from "./lib";

type Who = "guest" | Role;
const roles = (
  process.argv.find((a) => a.startsWith("--roles="))?.slice(8) ?? "guest,tourist,business"
)
  .split(",")
  .filter(Boolean) as Who[];
const LINKS = Number(process.argv.find((a) => a.startsWith("--links="))?.slice(8) ?? 4);

const PUBLIC = [
  "/home",
  "/map",
  "/experiences",
  "/community",
  "/community-experiences",
  "/businesses",
  "/itineraries",
  "/culture-history",
  "/useful-info",
  "/impact",
  "/news-alerts",
  "/login",
  "/signup",
  "/forgot-password",
  "/business-register",
  "/para-negocios",
  "/terms",
  "/privacy",
  "/creditos",
  "/precos-e-reembolsos",
];
const TOURIST = [
  "/dashboard",
  "/bookings",
  "/favorites",
  "/gamification",
  "/games",
  "/preferences",
  "/settings",
];
const BUSINESS = ["/business-dashboard", "/settings"];
const ADMIN = ["/admin"];

/** Where each role should end up when it opens a path (undefined = stays on the path). */
function expected(who: Who, path: string): string | undefined {
  const priv = [...TOURIST, ...BUSINESS, ...ADMIN];
  if (who === "guest" && priv.includes(path)) return "/login";
  if (
    who === "tourist" &&
    (BUSINESS.includes(path) || ADMIN.includes(path)) &&
    path !== "/settings"
  )
    return "not:" + path;
  if (who === "business" && ADMIN.includes(path)) return "not:" + path;
  if (who !== "guest" && ["/login", "/signup", "/forgot-password"].includes(path)) return "any";
  return undefined;
}

interface Row {
  who: Who;
  route: string;
  action: string;
  result: "PASS" | "FAIL" | "SKIP";
  note: string;
}
const rows: Row[] = [];
const add = (r: Row) => {
  rows.push(r);
  console.log(`${r.result} ${r.who} ${r.route} | ${r.action} | ${r.note}`);
};

/** Console errors that come from the environment, not the app (local wrangler, blocked trackers). */
const NOISE = [/favicon/i, /Failed to load resource: net::ERR_BLOCKED_BY_CLIENT/i];

async function health(page: Page): Promise<{ ok: boolean; note: string }> {
  await page.waitForLoadState("load").catch(() => {});
  await page.waitForTimeout(1500);
  const info = await page.evaluate(() => ({
    h1: document.querySelector("h1")?.textContent?.trim() ?? "",
    text: document.body?.innerText?.trim().length ?? 0,
    path: location.pathname + location.search,
  }));
  if (info.h1 === "404") return { ok: false, note: `404 at ${info.path}` };
  if (info.text < 40)
    return { ok: false, note: `blank screen at ${info.path} (${info.text} chars)` };
  return { ok: true, note: info.path };
}

function watch(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message.split("\n")[0]}`));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const t = m.text();
    if (NOISE.some((n) => n.test(t))) return;
    errors.push(t.split("\n")[0].slice(0, 160));
  });
  return errors;
}

async function internalLinks(page: Page): Promise<string[]> {
  const hrefs = await page.$$eval("a[href^='/']", (as) =>
    as
      .filter((a) => {
        const r = (a as HTMLElement).getBoundingClientRect();
        return r.width > 0 && r.height > 0 && (a as HTMLAnchorElement).target !== "_blank";
      })
      .map((a) => a.getAttribute("href")!),
  );
  return [...new Set(hrefs)].filter((h) => !h.startsWith("/auth") && !h.startsWith("//"));
}

const seenLinks = new Map<string, string>(); // href → first page where it was seen

async function auditPage(ctx: BrowserContext, who: Who, path: string) {
  const page = await ctx.newPage();
  const errors = watch(page);
  // Start from /home so the history has an entry behind the page (BackButton, browser back).
  await page.goto(BASE + "/home", { waitUntil: "load", timeout: 45000 });
  const res = await page.goto(BASE + path, { waitUntil: "load", timeout: 45000 });
  const h = await health(page);
  const final = new URL(page.url()).pathname;
  const want = expected(who, path);
  let redirectOk = true;
  let redirectNote = "";
  if (want === "/login") redirectOk = final === "/login";
  else if (want?.startsWith("not:")) redirectOk = final !== path;
  else if (want === undefined) redirectOk = final === path.split("?")[0];
  if (final !== path) redirectNote = ` → ${final}`;
  const status = res?.status() ?? 0;
  add({
    who,
    route: path,
    action: "open",
    result: h.ok && redirectOk && status < 400 ? "PASS" : "FAIL",
    note: `HTTP ${status}${redirectNote}${h.ok ? "" : `; ${h.note}`}${redirectOk ? "" : `; expected ${want ?? path}`}`,
  });
  if (!h.ok || final !== path.split("?")[0]) {
    add({
      who,
      route: path,
      action: "console",
      result: errors.length ? "FAIL" : "PASS",
      note: errors.slice(0, 2).join(" / ") || "0 errors",
    });
    await page.close();
    return;
  }

  // Main links: click, check the destination, browser back.
  const links = await internalLinks(page);
  for (const href of links) if (!seenLinks.has(href)) seenLinks.set(href, path);
  for (const href of links.filter((l) => l.split("?")[0] !== path).slice(0, LINKS)) {
    try {
      await page.locator(`a[href="${href}"]:visible`).first().click({ timeout: 5000 });
      await page
        .waitForURL((u) => u.pathname + u.search !== path, { timeout: 8000 })
        .catch(() => {});
      const d = await health(page);
      await page.goBack({ waitUntil: "load" });
      await page.waitForTimeout(1000);
      const back = new URL(page.url()).pathname;
      const ok = d.ok && back === path;
      add({
        who,
        route: path,
        action: `click ${href} + browser back`,
        result: ok ? "PASS" : "FAIL",
        note: `${d.note}${back === path ? "" : `; back went to ${back}`}`,
      });
      if (back !== path) await page.goto(BASE + path, { waitUntil: "load" });
    } catch (e) {
      add({
        who,
        route: path,
        action: `click ${href}`,
        result: "FAIL",
        note: (e as Error).message.split("\n")[0],
      });
      await page.goto(BASE + path, { waitUntil: "load" }).catch(() => {});
    }
  }

  // BackButton (aria-label Voltar): must leave the page to a working screen.
  const back = page.getByRole("button", { name: /^(Voltar|Back)$/ }).first();
  if (await back.isVisible().catch(() => false)) {
    await back.click();
    await page.waitForURL((u) => u.pathname !== path, { timeout: 8000 }).catch(() => {});
    const d = await health(page);
    const to = new URL(page.url()).pathname;
    add({
      who,
      route: path,
      action: "BackButton",
      result: d.ok && to !== path ? "PASS" : "FAIL",
      note: to === path ? "stayed on the page" : d.note,
    });
  }

  add({
    who,
    route: path,
    action: "console",
    result: errors.length ? "FAIL" : "PASS",
    note: errors.slice(0, 2).join(" / ") || "0 errors",
  });
  await page.close();
}

const browser = await launch();
for (const who of roles) {
  if (who !== "guest" && !credentialsFor(who)) {
    add({ who, route: "-", action: "session", result: "SKIP", note: "no test account" });
    continue;
  }
  const ctx = await newContext(browser, { lang: "pt", role: who === "guest" ? undefined : who });
  const paths =
    who === "guest"
      ? [...PUBLIC, ...TOURIST, ...BUSINESS, ...ADMIN]
      : who === "tourist"
        ? [...PUBLIC, ...TOURIST, ...BUSINESS, ...ADMIN]
        : [...BUSINESS, "/home", "/business-register", "/para-negocios", ...ADMIN];
  for (const p of paths) await auditPage(ctx, who, p);

  // Every internal link seen on the pages (detail pages included) opens without 404 or blank screen.
  const page = await ctx.newPage();
  const errors = watch(page);
  for (const [href, from] of seenLinks) {
    if (paths.includes(href.split("?")[0])) continue;
    errors.length = 0;
    const res = await page
      .goto(BASE + href, { waitUntil: "load", timeout: 45000 })
      .catch(() => null);
    const d = await health(page);
    add({
      who,
      route: href,
      action: `link (seen on ${from})`,
      result: d.ok && (res?.status() ?? 0) < 400 && errors.length === 0 ? "PASS" : "FAIL",
      note: `HTTP ${res?.status() ?? 0}; ${d.note}${errors.length ? `; ${errors[0]}` : ""}`,
    });
  }
  await page.close();
  seenLinks.clear();
  await ctx.close();
}
await browser.close();

const fails = rows.filter((r) => r.result === "FAIL").length;
const md = [
  `# Navegação — ${new Date().toISOString().slice(0, 16)}`,
  "",
  `${rows.length} verificações, ${fails} FAIL.`,
  "",
  "| Quem | Rota | Ação | Resultado | Nota |",
  "| --- | --- | --- | --- | --- |",
  ...rows.map(
    (r) =>
      `| ${r.who} | \`${r.route}\` | ${r.action} | ${r.result} | ${r.note.replace(/\|/g, "\\|")} |`,
  ),
].join("\n");
writeFileSync(join(outDir("navigation"), "report.md"), md + "\n");
console.log(`\n${rows.length} checks, ${fails} FAIL`);
process.exit(fails ? 1 : 0);
