/**
 * Writes the auth emails as Supabase templates to supabase/auth-templates/ (see
 * src/lib/email-templates/supabase-export.ts). Run: bun scripts/email/export-supabase-templates.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import {
  SUPABASE_TEMPLATES,
  renderSupabaseTemplate,
  templatesReadme,
} from "../../src/lib/email-templates/supabase-export";

const OUT = "supabase/auth-templates";
mkdirSync(OUT, { recursive: true });
for (const t of SUPABASE_TEMPLATES) {
  writeFileSync(join(OUT, t.file), await renderSupabaseTemplate(t));
  console.log(`${OUT}/${t.file}`);
}
writeFileSync(join(OUT, "README.md"), templatesReadme());
console.log(`${OUT}/README.md`);
