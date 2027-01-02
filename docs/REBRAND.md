# Rebranding EKAYA → Rovuma GO

Estado em 2027-01-02: **flag ligada** (`BRAND_DOMAIN_LIVE = true`, PR `rebrand/domain-live`). O
rovumago.com é o domínio principal na Lovable e o apoio@rovumago.com recebe email. Canonical, og:url,
og:image, sitemap, robots, JSON-LD, emails (texto, links e rodapé), rodapé, Termos e Política usam
Rovuma GO e rovumago.com. A nova versão legal (2027-01-02) entra com a migração 0092.

Falta só uma coisa com o domínio antigo à vista: o **remetente** dos emails de autenticação
(`noreply@exploreekaya.com`), porque `notify.rovumago.com` ainda não está verificado no Lovable
Emails (passo 3). Depois de verificado: `EMAIL_SENDER_DOMAIN_LIVE = true` em
`src/lib/brand-domain.ts`, num PR curto.

## 1. Inventário

Contagem inicial (main de 17/12/2026): **1007 ocorrências em 213 ficheiros** de "EKAYA", "Ekaya",
"ekaya" ou "exploreekaya".

### Muda (tudo o que o utilizador vê)

| Área                         | O que mudou                                                                                                                   | Onde                                                                                     |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Textos PT/EN                 | "EKAYA"/"EKAYA Explore" → "Rovuma GO" em 80 ficheiros (páginas, dicionários, assistente, painéis, admin, PDF do roteiro, 2FA) | `src/routes`, `src/components`, `src/lib/texts`, `src/lib/*-texts.ts`, `LanguageContext` |
| Logótipo                     | ícone redondo + "ROVUMA GO" (League Spartan), versões clara/escura pelo tema                                                  | `BrandLogo.tsx`, `src/lib/brand.ts`, `public/brand/mark-192.webp`                        |
| Ícones                       | favicon.ico (16/32/48), PWA 192/512, maskable 512, apple-touch 180                                                            | `public/`, gerados por `scripts/brand/generate-icons.ts`                                 |
| Imagem de partilha           | Open Graph 1200×630 a partir do logótipo claro                                                                                | `public/og-image.png`                                                                    |
| Manifest                     | "Rovuma GO — Explore Mozambique" / "Rovuma GO"                                                                                | `public/site.webmanifest`                                                                |
| SEO                          | título, `og:site_name`, `og:image:alt`, JSON-LD `Organization`/`WebSite` com `alternateName` EKAYA                            | `__root.tsx`, `home-head.ts`, `page-meta.ts`                                             |
| Emails do Auth (6 modelos)   | assunto, texto PT/EN, logótipo, rodapé; domínio de envio segue a flag                                                         | `src/lib/email-templates/*`, `src/routes/lovable/email/auth/*`                           |
| Ficheiros descarregados      | `rovumago-dados-….json`, `rovumago-<roteiro>.pdf`, `rovumago-modelo-importacao.csv`                                           | `settings.tsx`, `route-pdf-data.ts`, `AdminContent.tsx`                                  |
| User-Agent MET Norway        | `RovumaGO/<versão> <origem canónica>`                                                                                         | `src/lib/weather.ts`                                                                     |
| Fontes                       | League Spartan 700 e Montserrat 400, latin, só no logótipo                                                                    | `public/fonts/`                                                                          |
| Domínio e email (com a flag) | canonical, sitemap, Open Graph, emails, `apoio@` → rovumago.com; 301 do domínio antigo                                        | `brand-domain.ts`, `app-info.ts`, `legacy-domain.ts`                                     |
| BD (migração 0091, aplicada) | 18 entradas da FAQ do assistente e as notificações de 3 funções                                                               | `drizzle/migrations/0091_rebrand_db_texts.sql`                                           |
| Legal (proposta 0092)        | nova versão dos Termos e da Política (só nome e contacto) — **depois do advogado**                                            | `docs/legal/REBRAND-legal.md`, `docs/security/propostas/0092_…`                          |
| Documentação                 | CLAUDE.md, AGENTS.md, README, DESIGN, SEO, SECURITY, LAUNCH, MARKETING, OPERACAO, QA, email-templates                         | `docs/`                                                                                  |
| Skill de design              | `ekaya-design-system` → `rovuma-design-system` (pasta local, está em `.git/info/exclude`)                                     | `.agents/skills/`                                                                        |

### Não muda (de propósito)

| O quê                                                                                                                              | Porquê                                                                      |
| ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Tabelas, colunas, funções e buckets da BD                                                                                          | nomes técnicos; mudar parte o código e as políticas                         |
| Chaves internas `ekaya.*` (`localStorage`, `set_config`, sementes de quotas)                                                       | invisíveis; mudar apagaria preferências (idioma, tema) e reiniciaria quotas |
| Classes CSS dos pinos do mapa (`ekaya-pin`, …)                                                                                     | invisíveis                                                                  |
| Branches, nome do repositório (`ekaya-github`), projeto Lovable (`0109a201-…`, `ekaya-explore.lovable.app`)                        | infraestrutura                                                              |
| Textos legais em vigor (EKAYA, apoio@exploreekaya.com)                                                                             | só mudam com nova versão aprovada (`LEGAL_ENTITY`, `LEGAL_SUPPORT_EMAIL`)   |
| Identificação no rodapé/recibos (`LEGAL_ENTITY.name`)                                                                              | é a entidade legal, muda com os textos legais                               |
| Contas e negócio de teste ("EKAYA Teste …") e nomes de utilizadores                                                                | são dados                                                                   |
| Histórico: `EKAYA_FIXES.md`, `roadmap.md`, `docs/ia`, relatórios de auditoria, `.lovable/plan`, `backups/`, migrações já aplicadas | registo do que aconteceu                                                    |
| `scripts/qa/package.json` (`ekaya-qa`)                                                                                             | nome interno                                                                |
| `exploreekaya.com` em testes e docs                                                                                                | é o domínio em vigor até ligar a flag                                       |

### Onde o tamanho do PNG não chega (pedir o vetor ao designer)

O ícone original tem 753 px e não há SVG. Chega para tudo o que está na web (o maior uso é 512 px)
e para o Open Graph (logótipo de 1920 px). **Não chega** para:

- **ícone iOS 1024 px**: o ficheiro de 1024 entregue é maior do que o original de 753 px, por isso
  foi ampliado (fica ligeiramente mole na App Store);
- **ecrã de arranque** da app em tablets (2732 px) e **imagem de destaque da Play Store**
  (1024×500) com o ícone grande;
- impressão (cartazes, roll-ups, cartões), autocolantes e bordados;
- ícone adaptativo do Android com camadas separadas (frente/fundo) — pede o ícone **sem** o fundo
  areia e o aro, em camadas;
- o nome em texto vetorial (hoje é texto League Spartan desenhado pela app).

Pedir ao designer: SVG (ou AI/PDF vetorial) do ícone, do logótipo horizontal claro e escuro, e do
ícone em camadas para Android.

## 2. Passos (por ordem) — só tu

> Os valores entre `«…»` vêm do ecrã de cada serviço; os outros são para copiar tal como estão.

### Passo 1 — Cloudflare: domínio rovumago.com

1. Cloudflare → **Add a domain** → `rovumago.com` → plano **Free** (se o domínio foi comprado
   noutro registrador, trocar lá os nameservers pelos dois que o Cloudflare mostrar).
2. Ainda sem registos para a app: são criados no passo 2.

### Passo 2 — Lovable: Connect domain

1. Lovable → projeto → **Project → Settings → Domains → Connect domain** → `rovumago.com` →
   **Root domain**. Deixar ligado **Redirect www.rovumago.com → rovumago.com**. Não ligar "Uses
   Cloudflare or similar proxy".
2. **Manual setup** → copiar para o DNS do Cloudflare os registos da janela:

   | Tipo | Nome       | Valor              | Proxy        |
   | ---- | ---------- | ------------------ | ------------ |
   | A    | `@`        | «IP da Lovable»    | **DNS only** |
   | A    | `www`      | «o mesmo IP»       | **DNS only** |
   | TXT  | `_lovable` | «lovable_verify=…» | —            |

   Se houver registos CAA, têm de permitir `letsencrypt.org` ou `pki.goog`.

3. Esperar **Active**. **Ainda não** pôr o rovumago.com como domínio principal.

### Passo 3 — Lovable Emails: enviar de notify.rovumago.com

1. Lovable → **More → Emails → Set up domain** → `rovumago.com` (subdomínio de envio `notify`).
2. Copiar para o Cloudflare os registos que a janela mostrar (NS do `notify` ou SPF/DKIM/DMARC),
   todos em **DNS only**. Esperar o estado **Verified** (horas; até 72 h).
3. O webhook dos emails (`/lovable/email/auth/webhook`) já usa `notify.<domínio canónico>`: só passa
   a `notify.rovumago.com` quando ligares a flag (passo 7).

### Passo 4 — Cloudflare Email Routing: apoio@rovumago.com

1. Cloudflare → `rovumago.com` → **Email → Email Routing → Get started** → aceitar os registos
   MX/SPF/DKIM que o Cloudflare cria.
2. **Routing rules → Create routing rule**: `apoio` → **Send to an email** → o Gmail da equipa (o
   mesmo destino de `apoio@exploreekaya.com`).
3. Testar: enviar um email para `apoio@rovumago.com` e confirmar que chega.
4. **Manter** o reencaminhamento de `apoio@exploreekaya.com` (os Termos em vigor citam-no).

### Passo 5 — Auth: Site URL e Redirect URLs

Lovable → **Cloud → Users → Auth settings → URL configuration**:

- **Site URL**: `https://rovumago.com` (só no passo 7, ao ligar a flag; até lá fica
  `https://exploreekaya.com`)
- **Redirect URLs** — acrescentar já (manter as que existem):

  ```text
  https://rovumago.com/auth/callback
  https://www.rovumago.com/auth/callback
  https://exploreekaya.com/auth/callback
  https://www.exploreekaya.com/auth/callback
  ```

  Os emails antigos (confirmação e recuperação) levam `redirect_to=https://exploreekaya.com/...`:
  com o domínio antigo na lista, o Auth aceita-os, e o 301 leva a pessoa para rovumago.com com o
  mesmo caminho, os parâmetros e o `#…` (o browser mantém o fragmento).

### Passo 6 — Ensaio antes de ligar

1. `https://rovumago.com` abre a app com cadeado (ainda com canonical para exploreekaya.com — normal).
2. Email de teste para `apoio@rovumago.com` chega.
3. Lovable Emails: `notify.rovumago.com` **Verified**.

### Passo 7 — Ligar a flag (PR curto, feito por ti ou pedido a mim)

1. `src/lib/brand-domain.ts`: `BRAND_DOMAIN_LIVE = true`.
2. `public/robots.txt`: a linha `Sitemap:` passa a `https://rovumago.com/sitemap.xml` (o `seo.test`
   falha até mudar — de propósito).
3. `bun run ci` → merge → **Publish**.
4. Lovable → Domains → pôr **rovumago.com** como principal. Auth → **Site URL** =
   `https://rovumago.com`.
5. **301 do domínio antigo** — duas camadas:
   - **App** (já no código): pedidos que cheguem à app em `exploreekaya.com`, `www.exploreekaya.com`
     ou `www.rovumago.com` recebem 301 para `https://rovumago.com` + caminho + parâmetros
     (`src/lib/legacy-domain.ts`; exceto `/lovable/` e `/api/`, webhooks, e `/.well-known/`, ficheiros da app, que a Apple lê sem seguir redirects).
   - **Cloudflare** (recomendado, garante 301 mesmo que a Lovable responda antes da app):
     `exploreekaya.com` → **Rules → Redirect Rules → Create rule**:
     - Nome: `exploreekaya para rovumago (301)`
     - Expressão: `(http.host in {"exploreekaya.com" "www.exploreekaya.com"}) and not starts_with(http.request.uri.path, "/lovable/") and not starts_with(http.request.uri.path, "/api/") and not starts_with(http.request.uri.path, "/.well-known/")`
     - Then: **Dynamic** · `concat("https://rovumago.com", http.request.uri.path)` · **301** ·
       **Preserve query string** ligado → Deploy.
     - DNS de `exploreekaya.com`: registos `A @` e `A www` em **Proxied** (nuvem laranja), para a
       regra correr.
6. Confirmar:

   ```sh
   curl -sI "https://exploreekaya.com/itinerary/x?lang=en"   # 301 → https://rovumago.com/itinerary/x?lang=en
   curl -sI https://www.exploreekaya.com/                     # 301 → https://rovumago.com/
   curl -s https://rovumago.com/robots.txt | grep Sitemap     # https://rovumago.com/sitemap.xml
   ```

7. Pedir uma recuperação de palavra-passe de teste: o link abre `https://rovumago.com/auth/callback`.
   O email vem de `notify.exploreekaya.com` até `EMAIL_SENDER_DOMAIN_LIVE` ser ligado (passo 3).

**Efeito conhecido:** quem tinha sessão em exploreekaya.com tem de entrar outra vez em rovumago.com
(a sessão fica guardada por domínio no browser). As preferências de idioma e tema também recomeçam.

### Passo 8 — Google Search Console: "Mudança de endereço"

1. Adicionar a propriedade **Domínio** `rovumago.com` (registo TXT no Cloudflare) e confirmar que a
   de `exploreekaya.com` continua verificada.
2. Na propriedade `exploreekaya.com` → **Definições → Mudança de endereço** → escolher
   `rovumago.com` → **Validar e atualizar**. A ferramenta testa os 301 de várias páginas: só
   funciona depois do passo 7.
3. Na propriedade nova: **Sitemaps** → `https://rovumago.com/sitemap.xml`.
4. Manter os 301 **pelo menos 1 ano** (o Google recomenda manter os redirecionamentos muito tempo).
   Fonte: <https://support.google.com/webmasters/answer/9370220>.

### Passo 9 — Perfil de Empresa no Google

1. <https://business.google.com> → o perfil → **Editar perfil**:
   - Nome: `Rovuma GO`
   - Site: `https://rovumago.com`
   - Logótipo: `brand/source/icon-transparent-753.png`; capa: `public/og-image.png`.
2. Mudar o nome pode pedir nova verificação: fazer depois do passo 7, com o site já em
   rovumago.com.

### Passo 10 — Depois

- Aprovar e aplicar a **0091** (textos da BD) — pode ser logo após o merge deste PR.
- Advogado → **0092** + versão legal (ver `docs/legal/REBRAND-legal.md`).
- Redes sociais e materiais com o nome novo; `sameAs` no JSON-LD quando houver perfis.
- Aprovar a **paleta** (`docs/DESIGN.md` §6).
