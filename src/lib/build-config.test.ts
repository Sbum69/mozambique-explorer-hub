import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { PROJECT_VITE_CONFIG, isLovableSandbox } from "../../vite.config";

describe("build config without Lovable (docs/LEAVE-LOVABLE.md, A1)", () => {
  it("uses the Lovable package only inside Lovable's build and editor sandboxes", () => {
    expect(isLovableSandbox({})).toBe(false);
    expect(isLovableSandbox({ CI: "true" })).toBe(false);
    expect(isLovableSandbox({ LOVABLE_SANDBOX: "0" })).toBe(false);
    expect(isLovableSandbox({ LOVABLE_SANDBOX: "1" })).toBe(true);
    expect(isLovableSandbox({ DEV_SERVER__PROJECT_PATH: "/dev-server" })).toBe(true);
  });

  it("detects the sandbox the same way as the Lovable package", () => {
    const pkg = readFileSync(
      "node_modules/@lovable.dev/vite-tanstack-config/dist/index.js",
      "utf8",
    );
    expect(pkg).toContain('const SANDBOX_ENV_VAR = "DEV_SERVER__PROJECT_PATH"');
    expect(pkg).toContain('const LOVABLE_SANDBOX_ENV_VAR = "LOVABLE_SANDBOX"');
  });

  it("keeps the project's own settings in both paths", () => {
    expect(Object.keys(PROJECT_VITE_CONFIG.resolve?.alias ?? {})).toEqual([
      "entities/lib/decode.js",
      "entities/lib/encode.js",
    ]);
    expect(PROJECT_VITE_CONFIG.environments?.client?.build?.rollupOptions?.output).toBeDefined();
  });
});
