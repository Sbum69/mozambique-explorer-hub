# Variantes de aspeto (teste) — branches `feat/css-teste` e `feat/css-teste-c`

Três alternativas ao aspeto atual ("Capulana e Índico", `docs/DESIGN.md`). A e B usam **só tokens**
(cores, raios, sombras e tipos de letra). C usa tokens e algumas regras CSS limitadas a
`[data-variant="c"]` (ver "Variante C"). A lógica, a estrutura e os componentes não mudam. O aspeto
atual continua a ser a predefinição.

| Variante               | Ficheiro                   | Ideia                                                                                                                                                           |
| ---------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `default` (atual)      | `src/styles.css`           | Índico (azul-petróleo) como cor de ação, neutros frios, raio 10 px, contorno em vez de sombra, Bricolage Grotesque + Atkinson Hyperlegible                      |
| **A** — Terra e Índico | `src/themes/variant-a.css` | Mais quente e cultural: fundo areia, ação em **terracota** (terra), **azul do mar** como secundária, **ocre** nos destaques, raio 12 px, mesmas fontes          |
| **B** — Limpo          | `src/themes/variant-b.css` | Mais limpa e moderna: superfícies brancas, cinzentos neutros, o Índico como única cor de ação, **fontes do sistema**, raio 8 px, sombra leve nos cartões        |
| **C** — Foto primeiro  | `src/themes/variant-c.css` | Padrão de marketplace de experiências: **foto 4:3** nos cartões, branco quente, o Índico só em botões principais e estados ativos, raio 12 px, chips em cápsula |

As três têm tema claro e escuro.

## Como ver localmente

```sh
# Bash
VITE_THEME_VARIANT=a bun run dev      # variante A
VITE_THEME_VARIANT=b bun run dev      # variante B
VITE_THEME_VARIANT=c bun run dev      # variante C
bun run dev                           # atual

# PowerShell
$env:VITE_THEME_VARIANT='a'; bun run dev
```

Para um build igual ao de produção: `VITE_THEME_VARIANT=a bun run build`, e depois
`bunx wrangler@4.45.0 dev --port 4173 --local`. O HTML sai com `<html data-variant="a">`
(confirmado a 24/11/2026).

## Como passar uma variante a predefinição

Mudar **uma linha** em `src/lib/theme-variant.ts`:

```ts
export const DEFAULT_THEME_VARIANT: ThemeVariant = "a"; // ou "b", ou "c"
```

Depois:

- atualizar `docs/DESIGN.md`. A A muda a cor de ação e o raio; a B muda o raio, as fontes e as
  sombras; a C muda o raio (12 px), as fontes do texto e põe sombra nos cartões ao passar o rato.
  As três contrariam regras atuais do DESIGN.md;
- correr `bun run ci` e a QA de contraste.

Se a B ficar, as fontes da marca (`public/fonts`) deixam de ser usadas e podem deixar de carregar
(`src/lib/brand-fonts.ts`): é uma mudança de código à parte. Se a C ficar, o Atkinson Hyperlegible
deixa de ser usado (o Bricolage continua nos títulos grandes) e pode deixar de carregar. A faixa da capulana
(`capulana-band`) tem cores fixas no SVG e não muda com a variante.

## O que mudou fora dos tokens (exceções)

| Ficheiro                                | Mudança                                                                         | Porquê                           |
| --------------------------------------- | ------------------------------------------------------------------------------- | -------------------------------- |
| `src/routes/__root.tsx`                 | atributo `data-variant={variantAttribute()}` no `<html>`                        | é o interruptor das variantes    |
| `src/styles.css`                        | três `@import` dos ficheiros das variantes                                      | carregar os tokens das variantes |
| `src/lib/theme-variant.ts` (novo)       | constante `DEFAULT_THEME_VARIANT` e leitura de `VITE_THEME_VARIANT`             | a "linha única"                  |
| `src/lib/theme-variants.test.ts` (novo) | contraste AA dos pares principais e tokens completos, nas 3 variantes × 2 temas | verificação no CI                |
| `src/themes/variant-c.css`              | além dos tokens, regras limitadas a `[data-variant="c"]` (ver "Variante C")     | cartões, chips e filtros         |

Nenhum componente foi alterado.

## Contraste (AA)

- **Pares de tokens** (`theme-variants.test.ts`, corre no CI), em A, B e C, claro e escuro:
  - texto (4,5:1): texto e texto secundário sobre fundo, cartão e muted; texto sobre todos os botões
    cheios (primário, secundário, accent, sucesso, aviso, destrutivo); ligações (`primary`) e erros
    sobre fundo e cartão; barra lateral;
  - controlos e foco (3:1): contorno dos campos (`input`) e anel de foco (`ring`) sobre fundo e cartão.
- **Páginas reais** (axe-core `color-contrast`): ver "Resultado da QA" abaixo.

## Variante C — "Foto primeiro"

Princípios de marketplaces de experiências e de apps de viagem (fotografia primeiro, cartões simples,
neutros com uma cor forte, mobile primeiro). Não copia logótipos, ícones, textos nem layouts de
nenhuma marca.

**Tokens** (`src/themes/variant-c.css`):

- neutros claros: fundo branco quente `#fbfaf7`, cartões brancos, texto quase preto `#1d1c1a`,
  bordas cinza claro `#e6e3dd`;
- uma cor de ação, o Índico `#0a6670` (escuro: `#4fb9c2`), em `primary`/`ring`. `secondary` e
  `accent` passam a neutros, para o azul-petróleo ficar só em botões principais, ligações e estados
  ativos. Ocre (`warning`) só nos destaques que já o usam;
- raio base 8 px: cartões (`rounded-xl`) 12 px, controlos 6 px;
- texto em fontes do sistema (uma família, com peso médio real e nada para descarregar). A fonte da
  marca (Bricolage) fica nos `h1` e nos títulos grandes que já usam `font-display`; o logótipo é SVG;
- sombra só em menus e janelas (`--shadow-overlay`) e nos cartões ao passar o rato. Em repouso, só
  contorno.

**Regras CSS** (todas começam por `:root[data-variant="c"]`):

| O quê                   | Onde se aplica                                                                                                            | Efeito                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Foto 4:3                | 1.º filho com `img.object-cover` de um cartão de lista (`.bg-card` com `hover:shadow` ou `.grid > * > .bg-card.flex-col`) | `aspect-ratio: 4/3`, recorte total                                                       |
| Zoom suave              | essa foto, ao passar o rato no cartão                                                                                     | `scale: 1.04` em 0,4 s; desligado com `prefers-reduced-motion: reduce` e em ecrãs táteis |
| Sombra ao passar o rato | cartões com `hover:shadow`                                                                                                | sombra suave, só com rato                                                                |
| Sem sombra em repouso   | `Card` com `border` e a sombra base do shadcn                                                                             | só a borda de 1 px                                                                       |
| Cartões simples         | títulos e preço dos cartões de lista                                                                                      | títulos a 600; preço em negrito na cor do texto (não azul)                               |
| Chip sobre a foto       | `Badge` dentro da foto                                                                                                    | fundo do cartão e texto escuro (em vez do azul cheio)                                    |
| Chips em cápsula        | `Badge` e botões de filtro com `aria-pressed`                                                                             | `border-radius: 9999px`, peso 500 nos chips                                              |
| Barra de categorias     | botões `rounded-full` com borda                                                                                           | ao passar o rato, contorno escuro em vez de azul (o azul fica para o ativo)              |
| Títulos de secção       | `h2`, `h3` (em `@layer base`, as classes dos componentes continuam a mandar)                                              | fonte do texto                                                                           |

**Ressalvas da C:**

- **Não há atividades publicadas na base de dados** (a 28/11/2026). A lista de atividades mostra o
  estado vazio e não existe página de detalhe de atividade. A captura "Detalhe" usa o **detalhe de um
  roteiro oficial** (`/itinerary/2222…`). Os cartões 4:3 veem-se nos roteiros; nas atividades,
  negócios e carris da página inicial só aparecem quando houver dados.
- As regras dependem de classes Tailwind e atributos dos componentes (`bg-card`, `hover:shadow-…`,
  `grid`, classes do `Badge`, `aria-pressed`). Se um componente mudar, a regra deixa de se aplicar
  e fica o aspeto dos tokens (falha segura, mas silenciosa). Como estão fora de `@layer`, ganham às
  utilidades Tailwind dentro desse âmbito.
- Negócios sem foto (`BusinessMark`) mantêm a altura fixa: numa grelha mista, os cartões ficam com
  alturas diferentes.
- Nos roteiros a 1280 px a grelha tem 2 colunas: as fotos 4:3 ficam grandes (cerca de 610 × 458 px).
- **Espaçamento em múltiplos de 8:** não mudou. O espaçamento está nas classes dos componentes (a
  maioria já usa 8/16/24 px; há 4/12/20 px). Mudar exigiria tocar nos componentes.
- As animações de entrada (framer-motion) dos componentes não mudaram. A C só garante que o zoom das
  fotos respeita `prefers-reduced-motion`.
- O `brand-fonts.ts` continua a carregar o Atkinson Hyperlegible, que na C não é usado no texto.
- Pesos: 400 no texto, 500 em rótulos e chips, 600 nos títulos dos cartões, 700 nos preços e `h1`.
  Os títulos a 600 são um quarto peso, escolhido para os cartões não ficarem pesados.

## Capturas das quatro variantes (28/11/2026, `feat/css-teste-c`)

Build de produção de cada variante (`VITE_THEME_VARIANT=… bun run build` + `wrangler dev`), Edge,
sem sessão, PT. JPEG qualidade 70, só a área visível. Telemóvel: 390 px emulado (escala 2).
Desktop: 1280 px. Claro e escuro em todas. Em cada captura confirmou-se o `<html data-variant>` e a
classe `dark`. 80 ficheiros, 6,8 MB.

- **Atividades:** estado vazio (não há atividades publicadas).
- **Detalhe:** detalhe do roteiro oficial "Maputo Cultural" (não há detalhe de atividade).
- **Painel do negócio:** sem sessão, por isso mostra `/login`. Não se usaram as contas de teste: os
  scripts de `scripts/qa/` leem o `.env`, e este bloco não o leu. **[POR FAZER]** Capturas com sessão.

| Página                                  | Ecrã      | Tema   | Atual                                                 | A                                               | B                                               | C                                               |
| --------------------------------------- | --------- | ------ | ----------------------------------------------------- | ----------------------------------------------- | ----------------------------------------------- | ----------------------------------------------- |
| Página inicial                          | desktop   | claro  | [ver](capturas/home-default-light-1280.jpg)           | [ver](capturas/home-a-light-1280.jpg)           | [ver](capturas/home-b-light-1280.jpg)           | [ver](capturas/home-c-light-1280.jpg)           |
| Página inicial                          | desktop   | escuro | [ver](capturas/home-default-dark-1280.jpg)            | [ver](capturas/home-a-dark-1280.jpg)            | [ver](capturas/home-b-dark-1280.jpg)            | [ver](capturas/home-c-dark-1280.jpg)            |
| Página inicial                          | telemóvel | claro  | [ver](capturas/home-default-light-390.jpg)            | [ver](capturas/home-a-light-390.jpg)            | [ver](capturas/home-b-light-390.jpg)            | [ver](capturas/home-c-light-390.jpg)            |
| Página inicial                          | telemóvel | escuro | [ver](capturas/home-default-dark-390.jpg)             | [ver](capturas/home-a-dark-390.jpg)             | [ver](capturas/home-b-dark-390.jpg)             | [ver](capturas/home-c-dark-390.jpg)             |
| Atividades (lista)                      | desktop   | claro  | [ver](capturas/experiencias-default-light-1280.jpg)   | [ver](capturas/experiencias-a-light-1280.jpg)   | [ver](capturas/experiencias-b-light-1280.jpg)   | [ver](capturas/experiencias-c-light-1280.jpg)   |
| Atividades (lista)                      | desktop   | escuro | [ver](capturas/experiencias-default-dark-1280.jpg)    | [ver](capturas/experiencias-a-dark-1280.jpg)    | [ver](capturas/experiencias-b-dark-1280.jpg)    | [ver](capturas/experiencias-c-dark-1280.jpg)    |
| Atividades (lista)                      | telemóvel | claro  | [ver](capturas/experiencias-default-light-390.jpg)    | [ver](capturas/experiencias-a-light-390.jpg)    | [ver](capturas/experiencias-b-light-390.jpg)    | [ver](capturas/experiencias-c-light-390.jpg)    |
| Atividades (lista)                      | telemóvel | escuro | [ver](capturas/experiencias-default-dark-390.jpg)     | [ver](capturas/experiencias-a-dark-390.jpg)     | [ver](capturas/experiencias-b-dark-390.jpg)     | [ver](capturas/experiencias-c-dark-390.jpg)     |
| Detalhe (roteiro oficial)               | desktop   | claro  | [ver](capturas/detalhe-default-light-1280.jpg)        | [ver](capturas/detalhe-a-light-1280.jpg)        | [ver](capturas/detalhe-b-light-1280.jpg)        | [ver](capturas/detalhe-c-light-1280.jpg)        |
| Detalhe (roteiro oficial)               | desktop   | escuro | [ver](capturas/detalhe-default-dark-1280.jpg)         | [ver](capturas/detalhe-a-dark-1280.jpg)         | [ver](capturas/detalhe-b-dark-1280.jpg)         | [ver](capturas/detalhe-c-dark-1280.jpg)         |
| Detalhe (roteiro oficial)               | telemóvel | claro  | [ver](capturas/detalhe-default-light-390.jpg)         | [ver](capturas/detalhe-a-light-390.jpg)         | [ver](capturas/detalhe-b-light-390.jpg)         | [ver](capturas/detalhe-c-light-390.jpg)         |
| Detalhe (roteiro oficial)               | telemóvel | escuro | [ver](capturas/detalhe-default-dark-390.jpg)          | [ver](capturas/detalhe-a-dark-390.jpg)          | [ver](capturas/detalhe-b-dark-390.jpg)          | [ver](capturas/detalhe-c-dark-390.jpg)          |
| Roteiros                                | desktop   | claro  | [ver](capturas/roteiros-default-light-1280.jpg)       | [ver](capturas/roteiros-a-light-1280.jpg)       | [ver](capturas/roteiros-b-light-1280.jpg)       | [ver](capturas/roteiros-c-light-1280.jpg)       |
| Roteiros                                | desktop   | escuro | [ver](capturas/roteiros-default-dark-1280.jpg)        | [ver](capturas/roteiros-a-dark-1280.jpg)        | [ver](capturas/roteiros-b-dark-1280.jpg)        | [ver](capturas/roteiros-c-dark-1280.jpg)        |
| Roteiros                                | telemóvel | claro  | [ver](capturas/roteiros-default-light-390.jpg)        | [ver](capturas/roteiros-a-light-390.jpg)        | [ver](capturas/roteiros-b-light-390.jpg)        | [ver](capturas/roteiros-c-light-390.jpg)        |
| Roteiros                                | telemóvel | escuro | [ver](capturas/roteiros-default-dark-390.jpg)         | [ver](capturas/roteiros-a-dark-390.jpg)         | [ver](capturas/roteiros-b-dark-390.jpg)         | [ver](capturas/roteiros-c-dark-390.jpg)         |
| Painel do negócio (sem sessão → /login) | desktop   | claro  | [ver](capturas/painel-negocio-default-light-1280.jpg) | [ver](capturas/painel-negocio-a-light-1280.jpg) | [ver](capturas/painel-negocio-b-light-1280.jpg) | [ver](capturas/painel-negocio-c-light-1280.jpg) |
| Painel do negócio (sem sessão → /login) | desktop   | escuro | [ver](capturas/painel-negocio-default-dark-1280.jpg)  | [ver](capturas/painel-negocio-a-dark-1280.jpg)  | [ver](capturas/painel-negocio-b-dark-1280.jpg)  | [ver](capturas/painel-negocio-c-dark-1280.jpg)  |
| Painel do negócio (sem sessão → /login) | telemóvel | claro  | [ver](capturas/painel-negocio-default-light-390.jpg)  | [ver](capturas/painel-negocio-a-light-390.jpg)  | [ver](capturas/painel-negocio-b-light-390.jpg)  | [ver](capturas/painel-negocio-c-light-390.jpg)  |
| Painel do negócio (sem sessão → /login) | telemóvel | escuro | [ver](capturas/painel-negocio-default-dark-390.jpg)   | [ver](capturas/painel-negocio-a-dark-390.jpg)   | [ver](capturas/painel-negocio-b-dark-390.jpg)   | [ver](capturas/painel-negocio-c-dark-390.jpg)   |

## Capturas do bloco anterior (24/11/2026)

Pasta `docs/design/capturas/`, em JPEG (qualidade 70, só a área visível). Nome do ficheiro:
`<página>-<variante>-<tema>-<largura>.jpg`.

- Desktop: 1280 px. Telemóvel: 390 px (emulação de telemóvel).
- Tema claro em todas as páginas. Tema escuro em desktop, só na página inicial e em negócios, para a
  pasta não crescer demasiado.
- As capturas de `home`, `roteiros` e `painel-negocio` de atual, A e B foram refeitas a 28/11/2026
  (mesmos nomes de ficheiro, escala 2 no telemóvel e tema escuro também).
- **Painel do negócio:** exige sessão de negócio. As capturas foram feitas sem conta (não se usaram
  as credenciais de teste), por isso mostram a página para onde a app manda quem não tem sessão.
  **[POR FAZER]** Capturas com sessão.

| Página                                  | Ecrã      | Tema   | Atual                                                 | A — Terra e Índico                              | B — Limpo                                       |
| --------------------------------------- | --------- | ------ | ----------------------------------------------------- | ----------------------------------------------- | ----------------------------------------------- |
| Página inicial                          | desktop   | claro  | [ver](capturas/home-default-light-1280.jpg)           | [ver](capturas/home-a-light-1280.jpg)           | [ver](capturas/home-b-light-1280.jpg)           |
| Página inicial                          | desktop   | escuro | [ver](capturas/home-default-dark-1280.jpg)            | [ver](capturas/home-a-dark-1280.jpg)            | [ver](capturas/home-b-dark-1280.jpg)            |
| Página inicial                          | telemóvel | claro  | [ver](capturas/home-default-light-390.jpg)            | [ver](capturas/home-a-light-390.jpg)            | [ver](capturas/home-b-light-390.jpg)            |
| Mapa                                    | desktop   | claro  | [ver](capturas/mapa-default-light-1280.jpg)           | [ver](capturas/mapa-a-light-1280.jpg)           | [ver](capturas/mapa-b-light-1280.jpg)           |
| Mapa                                    | telemóvel | claro  | [ver](capturas/mapa-default-light-390.jpg)            | [ver](capturas/mapa-a-light-390.jpg)            | [ver](capturas/mapa-b-light-390.jpg)            |
| Negócios                                | desktop   | claro  | [ver](capturas/negocios-default-light-1280.jpg)       | [ver](capturas/negocios-a-light-1280.jpg)       | [ver](capturas/negocios-b-light-1280.jpg)       |
| Negócios                                | desktop   | escuro | [ver](capturas/negocios-default-dark-1280.jpg)        | [ver](capturas/negocios-a-dark-1280.jpg)        | [ver](capturas/negocios-b-dark-1280.jpg)        |
| Negócios                                | telemóvel | claro  | [ver](capturas/negocios-default-light-390.jpg)        | [ver](capturas/negocios-a-light-390.jpg)        | [ver](capturas/negocios-b-light-390.jpg)        |
| Roteiros                                | desktop   | claro  | [ver](capturas/roteiros-default-light-1280.jpg)       | [ver](capturas/roteiros-a-light-1280.jpg)       | [ver](capturas/roteiros-b-light-1280.jpg)       |
| Roteiros                                | telemóvel | claro  | [ver](capturas/roteiros-default-light-390.jpg)        | [ver](capturas/roteiros-a-light-390.jpg)        | [ver](capturas/roteiros-b-light-390.jpg)        |
| Entrar                                  | desktop   | claro  | [ver](capturas/login-default-light-1280.jpg)          | [ver](capturas/login-a-light-1280.jpg)          | [ver](capturas/login-b-light-1280.jpg)          |
| Entrar                                  | telemóvel | claro  | [ver](capturas/login-default-light-390.jpg)           | [ver](capturas/login-a-light-390.jpg)           | [ver](capturas/login-b-light-390.jpg)           |
| Painel do negócio (sem sessão → /login) | desktop   | claro  | [ver](capturas/painel-negocio-default-light-1280.jpg) | [ver](capturas/painel-negocio-a-light-1280.jpg) | [ver](capturas/painel-negocio-b-light-1280.jpg) |
| Painel do negócio (sem sessão → /login) | telemóvel | claro  | [ver](capturas/painel-negocio-default-light-390.jpg)  | [ver](capturas/painel-negocio-a-light-390.jpg)  | [ver](capturas/painel-negocio-b-light-390.jpg)  |

42 ficheiros, 2.4 MB.

## Resultado da QA

Corrida local a 24/11/2026 (`wrangler dev`, Edge), sem contas de teste:

- **19 páginas de convidado** (as da QA em `scripts/qa/lib.ts`) × **3 aparências** (atual, A, B) × **2 temas** = 114 casos: **114/114 PASS**. Em cada caso:
  - 0 violações de contraste do axe-core (`color-contrast`);
  - 0 erros de hidratação;
  - 0 erros de página;
  - 0 avisos de CSP;
  - o `<html data-variant>` certo.
- Os scripts de `scripts/qa/` não correram tal como estão: leem o `.env.test.local` (contas de teste), que não se usou. As verificações acima são as mesmas para as páginas sem sessão.
  **[POR FAZER]** As páginas com sessão (painéis), com as contas de teste.
- Corrigido durante a QA: a barra de ações da página inicial (`HomeCta`) é escura de propósito
  (classe `.dark` própria) e ficava com os tokens escuros da aparência atual. Os ficheiros das
  variantes passaram a aplicar os seus tokens escuros também a `.dark` aninhados.

### Variante C (28/11/2026)

Build de produção da C (`wrangler dev`), Edge, sem contas de teste, com axe-core `color-contrast`
e erros de página, em 8 páginas (`/home`, `/experiences`, `/itineraries`, detalhe de roteiro,
`/businesses`, `/map`, `/login`, `/business-dashboard`) × 2 temas × 2 larguras (1280 e 390 px):

- **30/32 PASS** com 3 s de espera. As 2 falhas foram em `/map` a 390 px (claro e escuro): o texto
  "a carregar" do mapa (`animate-pulse`, `text-muted-foreground`) apanhado a meio da animação de
  opacidade. Repetido com 10 s de espera: **4/4 PASS** em `/map`. É um estado transitório e não é
  específico da C (a animação baixa a opacidade em qualquer variante), mas fica registado;
- 0 erros de página e o `<html data-variant="c">` certo em todos os casos;
- não se correu nas páginas com sessão (painéis). **[POR FAZER]**
