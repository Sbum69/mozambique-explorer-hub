# Identidade visual do EKAYA Explore — "Expedição"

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
- Logótipo "Coração do Índico" (`BrandLogo`, desenho em `src/lib/brand.ts`, ficheiros em `public/`):
  EKAYA em formas, o último A sem barra com um coração verde `#009739`, amarelo `#FCD116` e vermelho
  `#D21034`. Letras verde profundo `#0E4B3B` em fundo claro e areia `#F4EEE2` em fundo escuro, com
  contorno branco fino no coração. Estas cores são só do logótipo e dos ícones; a paleta da app não
  muda. Sem bandeira nem emblema. Em espaços estreitos, só o A com o coração (`mark`). Para mudar o
  desenho: editar `brand.ts` e voltar a gerar os ficheiros (o `brand.test.ts` confirma que coincidem).

## 5. Ordem de aplicação

1. Fundação (este bloco): tokens, fontes, forma, títulos, mapa tonalizado, utilitários.
2. Cabeçalho e barra lateral → home (herói com mapa real) → painel do turista.
3. Mapa, destinos, roteiros → experiências → reservas.
4. Conquistas e jogos (medalhões, XP) → comunidade.
5. Painel do negócio → admin → login, registo, definições.

Em cada passo: axe com 0 violações nos dois temas, PT/EN, larguras 320–1440 px sem cortes.
