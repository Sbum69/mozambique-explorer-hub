const fs = require("node:fs");
const lock = JSON.parse(fs.readFileSync("package-lock.json", "utf8"));
const all = new Map();
for (const [path, p] of Object.entries(lock.packages)) {
  if (!path) continue;
  const id = (p.name || path.split("node_modules/").pop()) + "@" + p.version;
  const kind = p.dev ? "Tooling" : p.optional ? "Optional" : "Runtime or peer";
  all.set(id, [id, p.license || "Check upstream", kind]);
}
const rows = [...all.values()].sort((a, b) => a[0].localeCompare(b[0]));
fs.writeFileSync(
  "THIRD_PARTY_LICENSES.md",
  [
    "# Dependency licence inventory",
    "",
    "Generated from the mobile npm lock. This includes platform-specific and development packages. This index does not replace licence and copyright notices. Verify the final binary, native dependencies, attribution, licences with multiple options and any missing metadata before distribution.",
    "",
    "The bundled Archivo, JetBrains Mono and Instrument Serif fonts use the SIL Open Font License. Font packages contain LICENSE_FONT. The Mozambique atlas is derived from public-domain Natural Earth data. Photo authors, sources, licence names and links are in src/lib/photo-credits.ts. Rights to Rovuma GO artwork and copied repository code must be confirmed by the operator.",
    "",
    "| Package | SPDX or declaration | Group |",
    "|---|---|---|",
    ...rows.map((r) => "| " + r.join(" | ") + " |"),
    "",
  ].join("\n"),
);
