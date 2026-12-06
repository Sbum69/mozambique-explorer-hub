# Recompensas dos negócios — auditoria (24/11/2026)

Resumo do que existe hoje. Fontes: migrações 0029, 0031, 0038, 0066, 0070 e 0074,
`src/lib/rewards.ts`, `src/components/BusinessRewards.tsx`, `src/components/AdminRewards.tsx` e
`src/routes/voucher.$rewardId.tsx`.

## Como funciona

| Peça                    | O que faz                                                                                                                                                                                                                                                                                       | Onde                                                   |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Recompensa (`rewards`)  | Título PT (obrigatório) e EN, descrição PT/EN, custo em pontos (> 0), stock (vazio = ilimitado), válida até (opcional), ativa/inativa, negócio dono                                                                                                                                             | 0031, 0038                                             |
| Quem cria               | **O dono do negócio**, só com o negócio **aprovado** (política de INSERT com `commercial_activity_public`). A política também deixa o admin criar, mas a administração não tem ecrã para isso                                                                                                   | 0038; `BusinessRewards.tsx`                            |
| Aprovação               | **Não há aprovação prévia do admin.** A recompensa fica ativa logo que é criada. O admin vê todas e pode desativá-las ou reativá-las depois (Admin → Recompensas)                                                                                                                               | `AdminRewards.tsx`; política "Active rewards readable" |
| Validação no formulário | Título PT com 2 a 120 caracteres; custo inteiro **de 1 a 100 000** (só no formulário; a BD só exige > 0); stock de 0 a 100 000 (só no formulário); data AAAA-MM-DD                                                                                                                              | `rewardSchema` (`src/lib/rewards.ts`)                  |
| Resgate                 | `redeem_reward`: atómico (lock por utilizador, um pedido por `request_id`). Recusa se a recompensa estiver inativa, se o negócio não estiver aprovado, se estiver expirada, se for o dono, se não houver stock ou se faltarem pontos. Debita os pontos em `points_ledger` e desconta 1 do stock | 0038                                                   |
| Voucher                 | Código `EK-…` por resgate. O turista vê-o em `/voucher/$rewardId`. O negócio (ou o admin) valida-o **uma vez** (`validate_voucher`: `used_at` e `used_by`)                                                                                                                                      | 0038; `voucher.$rewardId.tsx`                          |
| Pontos                  | Ganham-se com reserva concluída (100), paragem de roteiro com prova (20), roteiro concluído (150), jogos e quizzes. `points_ledger` só acrescenta linhas                                                                                                                                        | 0029, 0031, 0066                                       |
| Fotos dos jogos         | A regra "foto sem localização não conta" (0074) existe mas está **desligada** (`game_photo_location_required()` = false). Deve ser ligada antes de haver recompensas com valor real                                                                                                             | 0074                                                   |
| Pagamentos              | Nenhum. O negócio oferece o produto e entrega-o a quem mostrar o voucher                                                                                                                                                                                                                        | —                                                      |

## O que falta (proposta 0083, não aplicada)

1. **Limites na BD iguais aos do formulário:** custo de 1 a 100 000 pontos e stock até 100 000.
   Hoje só o formulário os aplica: um pedido direto à API pode gravar um custo de 2 mil milhões.
2. **Aviso de que o negócio é responsável pela entrega.** Não existe em nenhum texto: o formulário
   de recompensa só diz que os pontos são debitados.
   - Neste branch, o formulário e o passo de convite passam a dizê-lo (PT/EN).
   - A cláusula nos Termos fica para o advogado **[DECIDIR]**.
3. **[DECIDIR]** Aprovação prévia pelo admin. Hoje não existe, e o pedido manda manter as regras
   atuais. Fica só registado como opção.

## O que este branch acrescenta (sem mudar regras)

- Depois do registo do negócio: passo opcional "Oferece um produto como recompensa aos
  utilizadores", que se pode ignorar.
- No primeiro acesso ao painel: o passo `biz-rewards` do guia, que já existia e se pode saltar,
  com o mesmo texto.
- Ligação direta `/business-dashboard?reward=new`: abre o formulário "Nova recompensa" quando o
  negócio está aprovado. Se não estiver, leva à secção e mostra a mensagem de que é preciso
  aprovação.

## Atualização de 28/11/2026 (`feat/negocio-recompensas`)

Feito neste branch (só código, sem SQL):

- **Custo em pontos:** texto de ajuda por baixo do campo, em PT/EN, só com os valores documentados
  acima (100 pontos ≈ uma reserva paga concluída, ou 5 paragens com fotografia de prova; um roteiro
  concluído dá 150). Sem equivalências em dinheiro. Campo com máximo de 100 000.
- **Stock:** ajuda "vazio = ilimitado; se carregares códigos, o limite real passa a ser o número
  de códigos livres; cada resgate desconta 1".
- **Prazo:** aviso no formulário ("depois da data «Válida até» deixam de poder ser resgatadas e os
  vouchers por usar deixam de ser aceites depois da data") e, na criação, sugestão de preencher a
  data. "Válida até <data>" e o estado **Expirada** no cartão do negócio, na lista e no histórico de
  resgates do turista e no ecrã do voucher.

## Migrações 0086 e 0087 (aplicadas em 28/11/2026)

Registadas em `drizzle/migrations/` (journal idx 81 e 82), cópias byte a byte de
`docs/security/propostas/` (sha256 `212e581b…6aa3` e `2183bee0…1f8a`).

| Peça                                   | O que faz                                                                                                                                                                                                                                                                                                                                                                                           | Onde                                                    |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Tipo (`rewards.kind`, 0086)            | Produto, desconto, voucher ou serviço (opcional). Campo "Tipo" no formulário; etiqueta no cartão do negócio e na lista do turista                                                                                                                                                                                                                                                                   | `BusinessRewards.tsx`, `AchievementsSections.tsx`       |
| Fotografia (`rewards.image_url`, 0087) | Opcional, JPG/PNG/WebP até 3 MB, com pré-visualização, trocar e remover. Vai para o bucket público `reward-images` em `<business_id>/<uuid>.<ext>` (só o dono escreve) e o URL público fica em `image_url` (máx. 500). A foto antiga é apagada depois de guardar. Sem foto (ou se não carregar) aparece o ícone de presente. Aparece no cartão do negócio, na lista do turista e no ecrã do voucher | `reward-images.ts`, `RewardImage.tsx`                   |
| Códigos (`reward_codes`, 0087)         | Botão "Códigos" em cada recompensa: caixa de texto (um por linha) e importar .csv/.txt (primeira coluna). Tira espaços, passa a maiúsculas, ignora repetidos e os que já existem, aceita 3–64 caracteres. Contagem "livres / atribuídos"; só se apagam os livres (com confirmação). Máximo 1000 por recompensa: o formulário avisa antes e a BD recusa com `TOO_MANY_CODES`                         | `reward-codes.ts`, `RewardCodesPanel.tsx`               |
| Resgate                                | `redeem_reward` devolve também `delivered_code` (o código do pool; `null` sem pool). Quando os códigos acabam, devolve `out_of_stock` ("Recompensa esgotada"). O turista vê o voucher EK-… (para o balcão) e o código do negócio, cada um com botão copiar, logo após o resgate, no histórico e no ecrã do voucher. Um pedido repetido (`duplicate=true`) mostra os mesmos códigos                  | `games.ts` (`parseRedemption`), `voucher.$rewardId.tsx` |
| Validação                              | `validate_voucher` aceita o EK-… **ou** o código do pool e responde `validated`, `already_used` (com a data) ou `expired` ("Esta recompensa expirou em <data>"; o voucher **não** fica usado)                                                                                                                                                                                                       | `rewards.ts` (`voucherResultText`)                      |

Crédito das fotografias das recompensas: são enviadas pelo próprio negócio (como a foto de perfil),
por isso não entram em `photo-credits.ts`.

- Com fotografia, o formulário só guarda depois de marcar "Confirmo que a foto é minha ou que tenho
  autorização para a usar" (de novo a cada edição e a cada foto nova).
- O crédito "Foto: <nome do negócio>" aparece na fotografia (mesmo aspeto do `PhotoCredit`) na lista
  do turista e no ecrã do voucher, e por baixo do título no cartão do negócio (`RewardImage.tsx`,
  `RewardPhotoCredit`). O nome vem do `businesses(name)` que as consultas já pediam.
- `/creditos` tem a secção "Fotografias de negócios e recompensas": são enviadas pelos próprios
  negócios, que garantem ter direito a usá-las; pedidos de remoção para `apoio@exploreekaya.com`.
