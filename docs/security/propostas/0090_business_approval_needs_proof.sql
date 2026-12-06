-- 0090 — A aprovação de um negócio exige pelo menos uma prova enviada (PROPOSTA, não aplicada).
--
-- PORQUÊ: o CEO decidiu (05/12/2026) que o negócio tem de mostrar que é um negócio, com um
-- comprovativo simples (qualquer um dos tipos da 0084; basta UM). O admin abre a prova e aprova o
-- negócio num só passo.
--
-- O QUE MUDA em admin_decide_business (0022):
--   1. Ao APROVAR, tem de existir pelo menos uma prova do negócio que não esteja rejeitada;
--      senão erro PROOF_REQUIRED. Rejeitar continua a não exigir nada.
--   2. Ao aprovar, as provas ainda "pending" passam a "approved" (decided_by/decided_at do admin) e
--      cada uma fica em admin_audit.
--   3. O resto é igual (FORBIDDEN, INVALID_DECISION, REASON_REQUIRED, NOT_PENDING).
-- Negócios já aprovados não são tocados. Mudança só de função: sem tabelas nem políticas novas.
--
-- ORDEM: só aplicar DEPOIS de VITE_BUSINESS_PROOF=on estar publicado (senão ninguém consegue enviar
-- prova e nenhum negócio novo seria aprovável).
--
-- REVERTER: voltar a correr a definição de admin_decide_business da 0022.

CREATE OR REPLACE FUNCTION public.admin_decide_business(_business_id uuid, _decision business_status, _reason text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE d record;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
  IF _decision NOT IN ('approved','rejected') THEN RAISE EXCEPTION 'INVALID_DECISION'; END IF;
  IF _decision = 'rejected' AND (_reason IS NULL OR char_length(btrim(_reason)) < 3) THEN RAISE EXCEPTION 'REASON_REQUIRED'; END IF;
  IF _decision = 'approved' AND NOT EXISTS (
       SELECT 1 FROM public.business_documents WHERE business_id = _business_id AND status <> 'rejected') THEN
    RAISE EXCEPTION 'PROOF_REQUIRED';
  END IF;
  UPDATE public.businesses
     SET status = _decision,
         verified = (_decision = 'approved'),
         rejection_reason = CASE WHEN _decision = 'rejected' THEN left(btrim(_reason), 1000) ELSE NULL END,
         decided_at = now(), decided_by = auth.uid()
   WHERE id = _business_id AND status = 'pending';
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_PENDING'; END IF;
  IF _decision = 'approved' THEN
    FOR d IN SELECT id, kind FROM public.business_documents WHERE business_id = _business_id AND status = 'pending' LOOP
      UPDATE public.business_documents SET status = 'approved', decided_by = auth.uid(), decided_at = now() WHERE id = d.id;
      INSERT INTO public.admin_audit (actor_id, action, entity, entity_id, before, after, reason)
      VALUES (auth.uid(), 'business_document_decision', 'business_documents', d.id::text,
              jsonb_build_object('status', 'pending', 'business_id', _business_id, 'kind', d.kind),
              jsonb_build_object('status', 'approved', 'business_id', _business_id, 'kind', d.kind),
              'approved with the business');
    END LOOP;
  END IF;
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_decide_business(uuid, business_status, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_decide_business(uuid, business_status, text) TO authenticated;
