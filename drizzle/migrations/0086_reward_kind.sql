-- =====================================================================================
-- PROPOSTA 0086 — tipo de recompensa (NÃO APLICADA)
-- -------------------------------------------------------------------------------------
-- Pedido (Bloco F): o negócio escolhe o tipo da recompensa: produto, desconto, voucher ou
-- serviço. A tabela rewards não tem onde o guardar, e o código não inventa um sítio (nem o
-- mete no título). Esta proposta só acrescenta uma coluna opcional; não mexe nas regras da 0083
-- (custo 1–100 000, stock 0–100 000 ou ilimitado) nem na regra de localização da 0074.
--
-- Depois de aplicada: tipos em types.ts, campo "Tipo" no BusinessRewards (rewardSchema) e na
-- lista do turista. Linhas antigas ficam com kind NULL ("sem tipo").
-- Idempotente. Reverter: ALTER TABLE public.rewards DROP COLUMN IF EXISTS kind;
-- Teste (BEGIN; … ROLLBACK;): inserir como dono de negócio aprovado com kind 'discount' → aceita;
-- com kind 'cash' → check_violation.
-- =====================================================================================
ALTER TABLE public.rewards ADD COLUMN IF NOT EXISTS kind text;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'rewards_kind_check') THEN
    ALTER TABLE public.rewards ADD CONSTRAINT rewards_kind_check
      CHECK (kind IS NULL OR kind IN ('product', 'discount', 'voucher', 'service'));
  END IF;
END $$;
