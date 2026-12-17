# Modelos de email do Supabase (gerados)

Gerados por `bun scripts/email/export-supabase-templates.ts` a partir de
`src/lib/email-templates/`. Não editar à mão: muda o modelo React e volta a gerar.

Usam-se só na fase B de `docs/LEAVE-LOVABLE.md` (SMTP da Resend no Supabase): colar cada ficheiro
no modelo do Supabase (Authentication → Emails) com o assunto indicado.

| Modelo no Supabase | Ficheiro | Assunto |
| --- | --- | --- |
| Confirm signup | `confirm-signup.html` | Confirma a tua conta Rovuma GO · Confirm your Rovuma GO account |
| Invite user | `invite-user.html` | Convite para a Rovuma GO · You're invited to Rovuma GO |
| Magic Link | `magic-link.html` | O teu link de entrada Rovuma GO · Your Rovuma GO sign-in link |
| Change Email Address | `change-email.html` | Confirma o novo email · Confirm your new email |
| Reset Password | `reset-password.html` | Nova palavra-passe Rovuma GO · Reset your Rovuma GO password |
| Reauthentication | `reauthentication.html` | Código de confirmação Rovuma GO · Your Rovuma GO confirmation code |
