# Identidade visual do Rovuma GO — "Expedição"

Escolhida em 2/12/2026 (Modelo 1 do canvas de redesign: versão escura e versão clara). Substitui a
DESIGN-1 "Capulana e Índico". Ideia: cartografia moderna de Moçambique + interface de dados precisa +
uma camada de jogo — um produto de viagem com tecnologia, não um template.

## 1. Temas

Os dois temas têm o mesmo peso. O claro segue o painel de negócio (areia e tinta); o escuro é a
"noite do Índico". Tudo vem dos tokens de `src/styles.css`.

| Token                  | Claro     | Escuro    | Uso                                                        |
| ---------------------- | --------- | --------- | ---------------------------------------------------------- |
| `--background`         | `#F4EEE2` | `#0B1512` | página (areia / noite)                                     |
| `--card`               | `#FBF8F2` | `#10201B` | superfícies                                                |
| `--popover`            | `#FBF8F2` | `#142822` | menus, diálogos                                            |
| `--muted`              | `#EAE1D0` | `#1B332B` | blocos rebaixados, barra lateral (claro)                   |
| `--foreground`         | `#0B1512` | `#EEF2EC` | texto                                                      |
| `--muted-foreground`   | `#4A5650` | `#A8B8AF` | texto secundário (≥ 4,5:1)                                 |
| `--border`             | `#D6CAB3` | `#24443A` | linhas de 1 px                                             |
| `--input`              | `#7D7462` | `#5F7D72` | contornos de controlos (≥ 3:1)                             |
| `--primary`            | `#0E4B3B` | `#3FC1B0` | ação (Mangal no claro, Lagoa no escuro), links, foco       |
| `--primary-foreground` | `#F4EEE2` | `#0B1512` | texto sobre `--primary`                                    |
| `--secondary`          | `#0E6E63` | `#7FB89A` | segunda cor, rotas no mapa                                 |
| `--warning` (Caju)     | `#F2B544` | `#F2B544` | **só gamificação**: XP, níveis, recompensas (texto escuro) |
| `--attention` (Brasa)  | `#B8441F` | `#F0643C` | pendente, avisos (`text-attention`)                        |
| `--success`            | `#1D6B52` | `#6CC08A` | confirmado, concluído                                      |
| `--destructive`        | `#B3261E` | `#FF7A6B` | erro, cancelar, apagar                                     |

Os estados nunca são só cor: cada badge tem texto e ícone. Contrastes verificados (texto ≥ 4,5:1,
contornos ≥ 3:1) nos dois temas.

## 2. Tipografia

| Papel    | Família          | Uso                                                                 |
| -------- | ---------------- | ------------------------------------------------------------------- |
| Display  | Archivo          | títulos de página e secção: 800, `font-stretch` 118 %, MAIÚSCULAS   |
| Texto/UI | Archivo          | texto, formulários, botões (400–600, largura normal)                |
| Acento   | Instrument Serif | uma palavra em itálico dentro de um título (`accent-word`)          |
| Dados    | JetBrains Mono   | rótulos, coordenadas, códigos, XP, números (`eyebrow`, `font-mono`) |

Os `h1`/`h2` dentro de `<main>` ficam automaticamente no estilo display (diálogos não). Fontes
servidas pelo próprio site (`public/fonts`, OFL, só latin), carregadas depois da primeira pintura.

## 3. Forma, textura e movimento

- **Raio**: `--radius` 6 px (cartões), 4 px em controlos, `full` só em chips e avatares.
- **Linhas, não sombras**: superfícies separadas por 1 px; uma elevação para menus e diálogos.
- **Textura topográfica** (`texture-topo`): curvas de nível atrás de heróis e faixas, nunca atrás de
  texto corrido sem um painel.
- **Mapa**: mosaicos OSM tonalizados para a paleta (areia de dia, noite no escuro); cantos de mira
  (`hud-frame`) e leituras em mono (coordenadas, zoom, escala).
- **Camada de jogo**: medalhões hexagonais (`hex`), anel e barra segmentada de XP em Caju.
- **Gradientes**: só como véu sobre fotografias. **Movimento**: só onde informa; respeita
  `prefers-reduced-motion`.

## 4. Regras de componentes

- Ícones só Lucide (traço 1,5–1,75). Sem emojis na interface.
- Botões: primário cheio (`primary`), secundário em contorno, fantasma em texto; destrutivo em
  `destructive`. Um primário por zona. O botão Caju ("Jogar", "Resgatar") só na gamificação.
- Badges de reserva: pendente em `attention`, confirmada em `primary`/`success`, concluída neutra,
  rejeitada em `destructive`, cancelada e não compareceu neutras — sempre com texto.
- Títulos de secção: rótulo `eyebrow` por cima ("01 / DESTINOS") + título display.
- Fotografias com crédito visível (`PhotoCredit`); sem foto real, estado vazio com textura.
- Logótipo **Rovuma GO** (12/2026, substitui o "Coração do Índico" do EKAYA): ícone redondo (sol
  vermelho, rio turquesa, dunas laranja, mapa de Moçambique em verde-escuro, aro vermelho) + nome
  "ROVUMA GO" em League Spartan Bold (GO em âmbar `#E0A030`) + subtítulo "EXPLORE MOZAMBIQUE" em
  Montserrat. Componente `BrandLogo`: o ícone é um WebP (`public/brand/mark-192.webp`), o nome é
  texto SVG com largura fixa (`textLength`), na cor do texto do tema (preto no claro, branco no
  escuro), como os dois ficheiros do designer. `mark` = só o ícone (menos de 375/390 px); `onDark` =
  sobre fotografia; `tagline` = com o subtítulo (rodapé, entrar, registo).
- As fontes League Spartan e Montserrat são **só do logótipo** (`font-brand`, `font-brand-sub`),
  nunca de títulos ou texto corrido; carregam depois da primeira pintura como as outras.
- Ficheiros de origem em `brand/source/` (PNG do designer; **ainda não há vetor**, ver
  `docs/REBRAND.md`). Ícones, Open Graph e logótipo do email gerados por
  `bun scripts/brand/generate-icons.ts` (o `brand.test.ts` confirma tamanhos e manifest).
- As cores do logótipo estão em `src/lib/brand.ts` e são só da marca. A paleta da app só muda com a
  proposta da secção 6, depois de aprovada.

## 5. Ordem de aplicação

1. Fundação (este bloco): tokens, fontes, forma, títulos, mapa tonalizado, utilitários.
2. Cabeçalho e barra lateral → home (herói com mapa real) → painel do turista.
3. Mapa, destinos, roteiros → experiências → reservas.
4. Conquistas e jogos (medalhões, XP) → comunidade.
5. Painel do negócio → admin → login, registo, definições.

Em cada passo: axe com 0 violações nos dois temas, PT/EN, larguras 320–1440 px sem cortes.

## 6. Proposta de paleta Rovuma GO (12/2026) — NÃO APLICADA

Cores extraídas do logótipo (agrupamento de píxeis do ícone 1024 px):

| Cor do logótipo        | Hex       | Onde aparece             |
| ---------------------- | --------- | ------------------------ |
| Sol (vermelho)         | `#C6062B` | sol e aro                |
| Rio (turquesa)         | `#048B8D` | rio, tom médio           |
| Rio profundo           | `#046365` | rio, sombra              |
| Rio claro              | `#1CA5AA` | rio, reflexos            |
| Mapa (verde-escuro)    | `#03413E` | mapa de Moçambique       |
| Duna (amarelo-laranja) | `#F9A302` | dunas                    |
| Duna clara             | `#FBCC5C` | reflexos das dunas       |
| Areia                  | `#F4EEE2` | fundo do ícone           |
| Âmbar (GO e estrela)   | `#E0A030` | logótipo completo        |
| Noite                  | `#0B1512` | fundo do logótipo escuro |

A areia e a noite **já são** os fundos atuais da app (`--background` claro e escuro): a base fica.
Proposta (ficheiro `docs/brand/palette-proposal.css`; capturas com `bun scripts/qa/shots.ts
--css=docs/brand/palette-proposal.css`):

| Token           | Claro atual → proposto                    | Escuro atual → proposto               | Contraste (proposto)                              |
| --------------- | ----------------------------------------- | ------------------------------------- | ------------------------------------------------- |
| `--primary`     | `#0E4B3B` Mangal → `#046365` Rio profundo | `#3FC1B0` Lagoa → `#2DB8B5` Rio claro | claro 6,1 (fundo) · 5,4 (muted); escuro 6,6 · 5,6 |
| `--secondary`   | `#0E6E63` → `#03413E` Mapa                | `#7FB89A` (igual)                     | claro 9,9; escuro 8,2                             |
| `--warning`     | `#F2B544` Caju → `#F9A302` Duna           | `#F2B544` → `#FBCC5C` Duna clara      | texto tinta por cima: 9,1 · 12,3                  |
| `--destructive` | `#B3261E` → `#C6062B` Sol                 | `#FF7A6B` → `#FF6F7D`                 | claro 5,3 (fundo) · 5,7 (cartão); escuro 6,9      |
| `--attention`   | `#B8441F` Brasa (igual)                   | `#F0643C` (igual)                     | 4,7 · 5,8                                         |
| restantes       | iguais                                    | iguais                                | —                                                 |

Notas da proposta:

- **Uma cor de ação** continua: o rio do logótipo (profundo no claro, claro no escuro). O verde do
  mapa passa a segunda cor (rotas), longe do verde de "confirmado" (`--success` não muda).
- **Brasa fica** para pendentes: o vermelho do sol vai para erro/apagar, para "pendente" não parecer
  erro. Os dois vermelhos distinguem-se também pelo texto e pelo ícone (estados nunca só por cor).
- A Duna, como preenchimento, tem 1,8:1 contra a areia, igual ao Caju atual: só se usa com texto
  tinta por cima e contorno de 1 px; nunca como único indicador.
- `theme-color` (head e manifest) passa a `#046365` com a aprovação.
- Para aplicar: copiar os valores para `:root` e `.dark` em `src/styles.css`, atualizar a tabela da
  secção 1 e correr `scripts/qa/contrast.ts` (0 violações nos dois temas).
