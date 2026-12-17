import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  SUPABASE_TEMPLATES,
  renderSupabaseTemplate,
  templatesReadme,
} from "./email-templates/supabase-export";

const DIR = "supabase/auth-templates";

describe("auth emails exported for Supabase SMTP (docs/LEAVE-LOVABLE.md, phase B)", () => {
  it("covers every email the Lovable hook sends today", () => {
    const hook = readFileSync("src/routes/lovable/email/auth/webhook.ts", "utf8");
    const types = [...hook.matchAll(/^ {12}(\w+): \{$/gm)].map((m) => m[1]);
    expect(types.sort()).toEqual(
      ["email_change", "invite", "magiclink", "reauthentication", "recovery", "signup"].sort(),
    );
    expect(SUPABASE_TEMPLATES).toHaveLength(types.length);
  });

  it("keeps the committed files in sync with the React templates", async () => {
    for (const t of SUPABASE_TEMPLATES) {
      const html = await renderSupabaseTemplate(t);
      expect(readFileSync(`${DIR}/${t.file}`, "utf8"), t.file).toBe(html);
      const variable =
        t.file === "reauthentication.html" ? "{{ .Token }}" : 'href="{{ .ConfirmationURL }}"';
      expect(html, t.file).toContain(variable);
    }
    expect(readFileSync(`${DIR}/README.md`, "utf8")).toBe(templatesReadme());
  });
});
