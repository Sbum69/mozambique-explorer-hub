/**
 * The auth emails as static HTML for Supabase's own templates (Authentication → Emails), used when
 * Supabase sends them through custom SMTP (Resend, docs/LEAVE-LOVABLE.md, phase B) instead of the
 * Lovable email hook (src/routes/lovable/email/auth/webhook.ts). Same React templates, with the
 * Supabase variables in place of the link and the code. scripts/email/export-supabase-templates.ts
 * writes them to supabase/auth-templates/; email-templates.test.ts checks those files stay current.
 */

import * as React from "react";
import { render } from "@react-email/render";

import { EMAIL_COPY } from "./copy";
import { EmailChangeEmail } from "./email-change";
import { InviteEmail } from "./invite";
import { MagicLinkEmail } from "./magic-link";
import { ReauthenticationEmail } from "./reauthentication";
import { RecoveryEmail } from "./recovery";
import { SignupEmail } from "./signup";

/** Supabase (Go template) variables. */
const URL = "{{ .ConfirmationURL }}";
const TOKEN = "{{ .Token }}";

export type SupabaseTemplate = {
  /** File name in supabase/auth-templates/. */
  file: string;
  /** Name of the template in the Supabase dashboard. */
  dashboard: string;
  subject: string;
  element: () => React.ReactElement;
};

export const SUPABASE_TEMPLATES: SupabaseTemplate[] = [
  {
    file: "confirm-signup.html",
    dashboard: "Confirm signup",
    subject: EMAIL_COPY.signup.subject,
    element: () => React.createElement(SignupEmail, { confirmationUrl: URL }),
  },
  {
    file: "invite-user.html",
    dashboard: "Invite user",
    subject: EMAIL_COPY.invite.subject,
    element: () => React.createElement(InviteEmail, { confirmationUrl: URL }),
  },
  {
    file: "magic-link.html",
    dashboard: "Magic Link",
    subject: EMAIL_COPY.magiclink.subject,
    element: () => React.createElement(MagicLinkEmail, { confirmationUrl: URL }),
  },
  {
    file: "change-email.html",
    dashboard: "Change Email Address",
    subject: EMAIL_COPY.email_change.subject,
    element: () =>
      React.createElement(EmailChangeEmail, {
        oldEmail: "",
        email: "",
        newEmail: "",
        confirmationUrl: URL,
      }),
  },
  {
    file: "reset-password.html",
    dashboard: "Reset Password",
    subject: EMAIL_COPY.recovery.subject,
    element: () => React.createElement(RecoveryEmail, { confirmationUrl: URL }),
  },
  {
    file: "reauthentication.html",
    dashboard: "Reauthentication",
    subject: EMAIL_COPY.reauthentication.subject,
    element: () => React.createElement(ReauthenticationEmail, { token: TOKEN }),
  },
];

export async function renderSupabaseTemplate(t: SupabaseTemplate): Promise<string> {
  const html = await render(t.element());
  return `${html}\n`;
}

/** supabase/auth-templates/README.md: which file goes where, with its subject. */
export function templatesReadme(): string {
  const rows = SUPABASE_TEMPLATES.map((t) => `| ${t.dashboard} | \`${t.file}\` | ${t.subject} |`);
  return [
    "# Modelos de email do Supabase (gerados)",
    "",
    "Gerados por `bun scripts/email/export-supabase-templates.ts` a partir de",
    "`src/lib/email-templates/`. Não editar à mão: muda o modelo React e volta a gerar.",
    "",
    "Usam-se só na fase B de `docs/LEAVE-LOVABLE.md` (SMTP da Resend no Supabase): colar cada ficheiro",
    "no modelo do Supabase (Authentication → Emails) com o assunto indicado.",
    "",
    "| Modelo no Supabase | Ficheiro | Assunto |",
    "| --- | --- | --- |",
    ...rows,
    "",
  ].join("\n");
}
