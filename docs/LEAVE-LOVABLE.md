# Sair da Lovable

Estado em 2026-12-17. O objetivo é o código, a base de dados e o alojamento do Rovuma GO deixarem de
depender da Lovable, por fases e sem parar o site. Cada fase só começa com aprovação.

| Fase | O quê                                                                       | Estado                |
| ---- | --------------------------------------------------------------------------- | --------------------- |
| A    | O código deixa de depender da Lovable. A BD e a publicação ficam iguais     | Em curso              |
| B    | Alojamento na conta Cloudflare própria e emails de autenticação pela Resend | À espera de aprovação |
| C    | BD num projeto Supabase próprio e fim da Lovable (pré-visualização, hosts)  | Por planear           |

## Fase A: código

A publicação continua a ser feita pela Lovable durante toda a fase A. A pré-visualização do editor da
Lovable pode deixar de funcionar (já não se edita por lá).

| Parte | Alteração                                                                                                                                                                                                                 | PR                              |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| A2    | Cliente Supabase sem o broker de sessão da pré-visualização (`previewAuthStorage.ts` removido). Em produção o broker já devolvia o `localStorage`, por isso nada muda no site e as sessões mantêm-se                      | `leave-lovable/fase-a`          |
| A3    | Os seis emails de autenticação exportados para HTML com as variáveis do Supabase (`supabase/auth-templates/`, `scripts/email/export-supabase-templates.ts`), para a fase B. O webhook da Lovable continua a enviar até lá | `leave-lovable/fase-a`          |
| A4    | Sai a dependência direta `@lovable.dev/webhooks-js` (sem uso; continua como dependência do `@lovable.dev/email-js`)                                                                                                       | `leave-lovable/fase-a`          |
| A5    | `drizzle.config.ts` lê `DATABASE_URL` (o nome antigo `LOVABLE_DB_MIGRATION_URL` continua a funcionar)                                                                                                                     | `leave-lovable/fase-a`          |
| A7    | Os endereços da Lovable ficam numa só lista: `CSP_SOURCES.lovable` (`src/lib/security-headers.ts`). `isPrivateHost` (`src/lib/app-url.ts`) continua a recusar hosts de pré-visualização como destino de emails            | `leave-lovable/fase-a`          |
| A8    | Este documento, `CLAUDE.md` e `README.md`                                                                                                                                                                                 | `leave-lovable/fase-a`          |
| A1    | Config de build explícita fora da Lovable; dentro do build da Lovable continua o pacote dela. PR à parte e o último, com a prova e os passos para reverter (abaixo)                                                       | `leave-lovable/a1-build-config` |

Ficam de propósito para a fase B:

- o nome do Worker em `wrangler.jsonc` (`tanstack-start-app`), porque a publicação pela Lovable pode
  depender dele;
- a rota `/lovable/email/auth/webhook` e o `@lovable.dev/email-js`, enquanto o hook de email do
  Supabase apontar para ela;
- o `@lovable.dev/vite-tanstack-config`, que o build dentro da Lovable continua a usar (ver A1).

### A1. Config de build

`vite.config.ts` tem dois caminhos:

- **Dentro do build da Lovable** (`LOVABLE_SANDBOX=1` ou `DEV_SERVER__PROJECT_PATH`, variáveis que só os
  ambientes da Lovable definem): usa o `@lovable.dev/vite-tanstack-config` com as mesmas opções de
  antes. Nesse ambiente o pacote faz coisas próprias da publicação da Lovable (saída em `dist/`, preset
  do Worker, ajuste do `wrangler.json`, pré-render), e copiá-las seria frágil. O que a Lovable publica
  não muda.
- **Em todos os outros sítios** (local, CI e o nosso deploy na fase B): uma config explícita, sem a
  Lovable, com o que o pacote fazia fora da Lovable. Ficam de fora as ferramentas de desenvolvimento
  do editor da Lovable (injeção de fontes, overlays de erro, proxy de assets, HMR gate).

Prova (2026-12-17, antes do PR):

| Verificação                                                                           | Resultado                                                                                                                                  |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Ruído: dois builds com a config antiga                                                | 595 de 597 ficheiros iguais byte a byte; diferem `nitro.json` e `server/index.mjs` (datas de build)                                        |
| Build normal (`.output/`): config antiga contra a nova                                | 595 iguais; os mesmos 2 ficheiros. Sem as datas e sem a ordem do manifesto de assets (249 entradas), iguais                                |
| Build da Lovable simulado (`LOVABLE_SANDBOX=1`, `dist/`): config antiga contra a nova | 595 iguais; os mesmos 2 ficheiros                                                                                                          |
| `routeTree.gen.ts`                                                                    | Igual                                                                                                                                      |
| Worker do build novo (`wrangler dev`)                                                 | Páginas públicas 200 com título e `h1` do servidor; 404 em rota inexistente; CSP aplicada; webhook Stripe 404 com os pagamentos desligados |
| `bun run dev`                                                                         | Arranca na porta 8080 e responde com SSR                                                                                                   |

A simulação local não reproduz tudo o que a Lovable faz ao publicar (por exemplo, se usa o preset
`lovable-fetch-bundle`). Mas, nesse ambiente, a config nova chama o mesmo pacote com as mesmas opções,
por isso o resultado é o mesmo que hoje.

#### Reverter, se a publicação pela Lovable falhar

1. Na Lovable, voltar à versão publicada anterior (histórico de versões do projeto), para o site
   voltar ao ar de imediato.
2. No GitHub, reverter o merge do PR `leave-lovable/a1-build-config` (botão **Revert** no PR, ou
   `git revert -m 1 <merge>` num branch novo e PR). Repõe o `vite.config.ts` anterior e tira o
   `lightningcss` das devDependencies. Não há mais nada a desfazer: o A1 não mexe na BD, nas rotas
   nem nos secrets.
3. Depois de o revert entrar na `main`, publicar outra vez pela Lovable.
4. Guardar o log do build que falhou (a Lovable mostra-o na publicação) para perceber a causa antes de
   tentar outra vez.

### A9 (proposta, não feita): pacotes vindos do mirror da Lovable

O `bun.lock` vai buscar 220 pacotes ao mirror npm da Lovable
(`europe-west4-npm.pkg.dev/lovable-core-prod/sandbox-npm-cache`). Hoje está aberto, mas se fechar a
instalação falha. A correção é regenerar o lockfile a partir do registo npm público, com as mesmas
versões e os mesmos hashes de integridade, num PR só para isso. Fica à espera de aprovação.

## Fase B: alojamento e emails (só com aprovação, depois da fase A estável em produção)

Pré-requisito: o domínio `rovumago.com` comprado e com o DNS na mesma conta Cloudflare.

### B1. Token de deploy da Cloudflare (permissões mínimas)

O token e o id da conta vão para os secrets do GitHub (Settings → Secrets and variables → Actions),
com os nomes `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`. Nunca no chat nem no repositório.

1. Cloudflare → **Manage account → Account API tokens → Create Token → Custom token**.
2. Permissões:
   - **Account → Workers Scripts → Edit** (publicar o Worker);
   - **Account → Account Settings → Read** (o `wrangler` lê a conta);
   - **Zone → Workers Routes → Edit**, só se o site for servido por rotas na zona.
3. **Account Resources:** só a tua conta. **Zone Resources:** só `rovumago.com` (e `exploreekaya.com`
   enquanto existir).
4. Opcional: limitar por IP não serve para o GitHub Actions (os IPs mudam). Dar uma data de fim e
   renovar.
5. Copiar o token uma vez para o secret `CLOUDFLARE_API_TOKEN`. O id da conta está na página inicial
   da conta (Account ID) → secret `CLOUDFLARE_ACCOUNT_ID`.

A Cloudflare tem também o modelo **Edit Cloudflare Workers**, que dá mais permissões do que as
necessárias (KV, R2, Pages…). Usar o token mínimo; se o primeiro deploy de teste falhar por falta
de uma permissão, acrescentar só essa.

### B2. Emails de autenticação pela Resend (SMTP no Supabase)

Plano gratuito da Resend (página de preços, 2026-12-17): 3 000 emails por mês, **100 por dia** (o dia
conta em UTC), 3 domínios, 30 dias de histórico, SMTP incluído, sem pagar excedentes: o email 101 do
dia falha. Cada destinatário conta. O plano Pro (20 USD/mês, 50 000 emails) tira o limite diário.
Para um lançamento com muitos registos no mesmo dia, 100 emails podem não chegar.

1. Criar a conta na Resend.
2. **Domains → Add domain**: usar um subdomínio só para estes emails, como a Resend recomenda, por
   exemplo `notify.rovumago.com` (o mesmo que o código já usa com a Lovable).
3. No DNS da Cloudflare, criar exatamente os registos que a Resend mostrar para esse subdomínio
   (normalmente um MX e um TXT de SPF num nome `send.…`, e um TXT de DKIM em `resend._domainkey.…`).
   Na Cloudflare, estes registos ficam **DNS only** (sem o proxy laranja). Esperar o estado
   **Verified**.
4. DMARC: um TXT em `_dmarc.rovumago.com` a começar por `v=DMARC1; p=none; rua=mailto:<email da equipa>`;
   subir para `p=quarantine` depois de algumas semanas de relatórios limpos.
5. Resend → **API Keys → Create**, com permissão só de envio (**Sending access**) e só para esse
   domínio. A chave é a palavra-passe do SMTP: vai diretamente para o Supabase, nunca para o chat.
6. Supabase → **Authentication → Emails → SMTP Settings**:
   - host `smtp.resend.com`, porta `465`, utilizador `resend`, palavra-passe = a chave da Resend;
   - remetente `noreply@notify.rovumago.com`, nome `Rovuma GO`.
7. Supabase → **Authentication → Emails → Templates**: colar cada ficheiro de
   `supabase/auth-templates/` com o assunto do `README.md` dessa pasta.
8. Desligar o hook de email da Lovable (Send Email Hook) só depois de um email de teste chegar
   pela Resend. A partir daí, a rota `/lovable/email/auth/webhook` e o `@lovable.dev/email-js` podem
   sair do código.

Os passos 6 a 8 mudam a configuração de autenticação da BD: mostro antes o que muda e espero
aprovação.

### B3. Alojamento

Com o token da B1: workflow de deploy no GitHub Actions (`cloudflare/wrangler-action`), Worker com
nome próprio, secrets do Worker (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`,
`SUPABASE_SERVICE_ROLE_KEY` e os restantes) e o domínio ligado ao Worker. Plano detalhado antes de
começar.

Fontes: [preços da Resend](https://resend.com/pricing),
[Resend com o SMTP do Supabase](https://resend.com/docs/send-with-supabase-smtp),
[domínios na Resend](https://resend.com/docs/dashboard/domains/introduction),
[Workers no GitHub Actions](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/),
[permissões dos tokens da Cloudflare](https://developers.cloudflare.com/fundamentals/api/reference/permissions/).
