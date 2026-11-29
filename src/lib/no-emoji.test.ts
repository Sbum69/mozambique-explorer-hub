import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The interface uses Lucide icons, never emojis (docs/DESIGN.md, "Capulana e Índico").
 * This guards every source file in src/ (code, texts and static data).
 */
const SRC = join(process.cwd(), "src");
const EMOJI = /\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]/u;
// Typographic symbols that are Extended_Pictographic but are plain text, not emoji.
const ALLOWED = new Set(["©", "®", "™", "↔", "↕", "‼", "⁉"]);

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(ts|tsx|css)$/.test(name) && !name.endsWith(".test.ts") ? [path] : [];
  });
}

describe("no emojis in the interface", () => {
  it("src/ has no emoji characters", () => {
    const hits: string[] = [];
    for (const file of files(SRC)) {
      readFileSync(file, "utf8")
        .split("\n")
        .forEach((line, i) => {
          for (const ch of line) {
            if (EMOJI.test(ch) && !ALLOWED.has(ch)) {
              hits.push(`${relative(SRC, file)}:${i + 1} ${ch}`);
              break;
            }
          }
        });
    }
    expect(hits).toEqual([]);
  });
});
