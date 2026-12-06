# Migração 0084 — prova de que é negócio

Estado: **aplicada em 28/11/2026** (`drizzle/migrations/0084_business_proof.sql`, cópia byte a byte de
`0084_business_proof.sql` desta pasta, sha256 `45a2e1e6…dce260`; journal idx 80). O cabeçalho do
SQL ainda diz "proposta, não aplicada" porque o ficheiro não pode mudar (o hash tem de bater). Guião de teste em
`docs/security/testes/0084_business_proof.sql` (corre numa transação e termina em `ROLLBACK`).

## O que está no código (ligado)

- Interruptor: `VITE_BUSINESS_PROOF` (`src/lib/business-proof.ts`). **Ligado por omissão**; só
  `VITE_BUSINESS_PROOF=off` o desliga.
- Regra simples: **basta uma prova, de qualquer tipo** — alvará/licença, certidão de registo
  comercial, NUIT, carta da associação, carta do líder comunitário ou fotografia do local. Já não se
  pede "carta **e** fotografia" no caminho informal: a carta ou a fotografia chega.
  - Imagens (JPEG, PNG, WebP, HEIC/HEIF) ou PDF, até 5 MB; a fotografia tem de ser imagem.
  - Texto: "Envia um documento ou uma fotografia que mostre que o negócio existe. Só a administração vê."
- Registo do negócio (`/business-register`, passo 2): obriga a escolher um ficheiro. O negócio é
  criado primeiro (pendente) e só depois se envia a prova. Se a tabela ou o bucket não existirem, o
  registo continua e aparece "Provas indisponíveis"; se o envio falhar, o registo continua e a
  pessoa é mandada enviar a prova pelo painel do negócio.
- Painel do negócio (`BusinessManagement` → `BusinessOwnerProofs`): lista as provas com o estado
  (pendente, aprovada, rejeitada com o motivo) e permite enviar outra (o mesmo `BusinessProofFields`
  e o mesmo caminho `<uid>/<negócio>/…` que as políticas da 0084 exigem). Sem nenhuma prova, avisa
  que o negócio não pode ser aprovado.
- Painel do admin (Negócios): "Ver provas" em cada negócio com dono; abre cada ficheiro por URL
  assinada de 60 s, aprova ou rejeita com motivo (mín. 3 caracteres). Um negócio sem nenhuma prova
  que conte (nenhuma enviada, ou todas rejeitadas: a regra da 0090) tem o botão "Aprovar" desativado,
  com a explicação "Este negócio ainda não enviou nenhuma prova". Se a BD recusar a aprovação com
  `PROOF_REQUIRED` (proposta 0090), aparece a mesma mensagem em PT/EN. No painel do negócio, quando
  todas as provas foram rejeitadas, aparece o aviso para enviar outra.

## Por fazer

1. Atualizar `src/integrations/supabase/types.ts` com a tabela e a função (e tirar o cliente
   "solto" de `business-proof.ts`).
2. Proposta **0090** (`docs/security/propostas/0090_business_approval_needs_proof.sql`, sha256
   `d269558c…26b763`, testada, **não aplicada**, fora do journal): `admin_decide_business` passa a
   recusar a aprovação sem pelo menos uma prova não rejeitada (`PROOF_REQUIRED`) e, ao aprovar, marca
   as provas pendentes como aprovadas (com `admin_audit`). Ordem: só aplicar **depois** de publicada
   uma versão com a prova ligada (esta já a liga por omissão). Até lá, o bloqueio é só no botão do
   admin.

## Decisões pendentes

- **[DECIDIR PELO ADVOGADO]** Lista de documentos aceites (a proposta atual é a lista acima) e se o
  NUIT ou uma fotografia sozinhos provam a atividade.
- **[DECIDIR PELO ADVOGADO]** Prazo de conservação dos documentos (aprovados e rejeitados) e o que
  acontece quando o negócio é apagado (hoje: `ON DELETE CASCADE` apaga as linhas; os ficheiros no
  bucket só o admin apaga). Falta também a base legal e o texto na Política de Privacidade.
