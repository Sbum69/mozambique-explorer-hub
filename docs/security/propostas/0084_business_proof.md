# Migração 0084 — prova de que é negócio

Estado: **aplicada em 28/11/2026** (`drizzle/migrations/0084_business_proof.sql`, cópia byte a byte de
`0084_business_proof.sql` desta pasta, sha256 `45a2e1e6…dce260`; journal idx 80). O cabeçalho do
SQL ainda diz "proposta, não aplicada" porque o ficheiro não pode mudar (o hash tem de bater). Guião de teste em
`docs/security/testes/0084_business_proof.sql` (corre numa transação e termina em `ROLLBACK`).

## O que já está no código (desligado)

- Interruptor: `VITE_BUSINESS_PROOF=on` (`src/lib/business-proof.ts`). **Desligado por omissão.**
- Registo do negócio (`/business-register`, passo 2): com o interruptor ligado, obriga a escolher um
  caminho e a enviar pelo menos uma prova:
  - negócio registado: alvará/licença, certidão de registo comercial ou NUIT;
  - negócio comunitário informal: carta da associação ou do líder comunitário **e** pelo menos uma
    fotografia do local.
  - Imagens (JPEG, PNG, WebP, HEIC/HEIF) ou PDF, até 5 MB cada; as fotografias têm de ser imagens.
  - Texto de privacidade: só a administração vê; serve apenas para verificar o negócio.
- O negócio é criado primeiro (pendente, como hoje) e só depois se enviam as provas. Se a tabela ou o
  bucket não existirem, o registo continua e aparece "Provas indisponíveis". Se o envio falhar, o
  registo também continua e a pessoa é mandada contactar o suporte.
- Painel do admin (Negócios): "Ver provas" em cada negócio com dono. Abre cada ficheiro por URL
  assinada de 60 s, aprova ou rejeita com motivo (mín. 3 caracteres). Se a tabela ou o bucket
  faltarem (outra base de dados), mostra "Provas indisponíveis".
- A regra atual não muda: o negócio fica pendente até o admin o aprovar (`admin_decide_business`), e
  só negócios aprovados publicam atividades.

## Para ligar

1. ~~Aprovar o SQL e correr o guião de teste.~~ Feito.
2. ~~Aplicar como migração `drizzle/migrations/0084_business_proof.sql` (+ journal, snapshot, hash).~~
   Aplicada em 28/11/2026.
3. Por fazer: atualizar `src/integrations/supabase/types.ts` com a tabela e a função (e tirar o cliente
   "solto" de `business-proof.ts`).
4. Por fazer: pôr `VITE_BUSINESS_PROOF=on` no build. **Continua desligado por omissão** até as
   decisões abaixo estarem tomadas.

## Decisões pendentes

- **[DECIDIR PELO ADVOGADO]** Lista de documentos aceites. Proposta atual: alvará/licença de
  atividade, certidão de registo comercial, NUIT; para negócios comunitários informais, carta da
  associação ou do líder comunitário mais fotografias do local. Falta confirmar se chegam, e se o
  NUIT sozinho prova a atividade.
- **[DECIDIR PELO ADVOGADO]** Prazo de conservação dos documentos (aprovados e rejeitados) e o que
  acontece quando o negócio é apagado (hoje: `ON DELETE CASCADE` apaga as linhas; os ficheiros no
  bucket só o admin apaga). Falta também a base legal e o texto na Política de Privacidade.
- **[DECIDIR]** Se a aprovação do negócio deve passar a exigir pelo menos uma prova aprovada (hoje
  não exige: seria uma mudança em `admin_decide_business`).
- **[DECIDIR]** Como reenviar provas depois de uma rejeição (hoje só no registo; não há envio a
  partir do painel do negócio).
