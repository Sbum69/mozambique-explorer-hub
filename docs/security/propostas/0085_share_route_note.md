# Proposta 0085 — partilhar um roteiro pessoal por link (NÃO IMPLEMENTADA)

Estado: **só proposta**. Não há SQL aplicado nem código. O Bloco G faz apenas a exportação em PDF,
que o utilizador partilha como ficheiro.

## Porquê não agora

Hoje um roteiro pessoal (não público) só é visível pelo dono (RLS). Um link público precisaria de
uma tabela nova e de uma função de leitura que contorne a RLS de forma controlada: é uma migração.

## Proposta

- Tabela `route_share_tokens`:
  - `token` aleatório (≥ 128 bits, gerado no servidor), `route_id`, `created_by`, `created_at`;
  - `expires_at` (opcional) e `revoked_at`.
- RLS: o dono cria, lista e revoga os seus tokens. O visitante (`anon`) **não** lê a tabela.
- Função `get_shared_route(_token)` (SECURITY DEFINER, `search_path` fixo), que devolve só o
  conteúdo do roteiro: título, dias, paragens, coordenadas e notas do catálogo. Só responde se o
  token existir, não estiver revogado nem expirado.
- Sem dados privados: nada de progresso, provas fotográficas, reservas, nome ou email do dono.
- Revogável a qualquer momento (`revoked_at = now()`), e o link deixa de funcionar logo.
- Limite de pedidos por IP na rota pública (como as quotas da 0079) e `noindex` na página.

## Decisões pendentes

- [DECIDIR] Prazo por omissão do link (sem prazo, 30 dias, 90 dias?).
- [DECIDIR] Se o roteiro partilhado pode ser importado por quem o recebe (cópia para a conta).
