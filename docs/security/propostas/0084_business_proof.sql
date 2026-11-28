-- =====================================================================================
-- PROPOSTA 0084 — prova de que é negócio (NÃO APLICADA)
-- -------------------------------------------------------------------------------------
-- Estado: proposta para revisão. Não está em drizzle/migrations nem no _journal.json.
-- Para aplicar: aprovação explícita deste SQL; depois copiar para
-- drizzle/migrations/0084_business_proof.sql (+ journal e snapshot) e registar o hash.
-- Guião de teste: docs/security/testes/0084_business_proof.sql (termina em ROLLBACK).
--
-- O que faz:
--   1) Tabela business_documents: provas enviadas pelo dono de um negócio (alvará/licença,
--      registo comercial, NUIT; ou, para negócios comunitários informais, carta da associação
--      ou do líder comunitário + fotografias do local). Estado pending → approved / rejected,
--      com motivo obrigatório na rejeição e quem/quando decidiu.
--   2) RLS em tudo: o dono vê e envia só as provas dos seus negócios (sempre como pending);
--      o admin (sessão aal2, has_role da 0050) vê todas. Ninguém altera nem apaga pelo browser.
--      O visitante (anon) não tem nenhum acesso.
--   3) Bucket privado business-proofs: só imagem (JPEG, PNG, WebP, HEIC/HEIF) e PDF, até 5 MB.
--      Caminho <uid do dono>/<id do negócio>/<ficheiro>. Envio só na própria pasta e para um
--      negócio seu; leitura pelo dono ou admin (o browser usa URL assinada de curta duração);
--      apagar só o admin; sem UPDATE.
--   4) Função admin_decide_business_document(_id, _decision, _reason): só admin, só provas
--      pending, motivo obrigatório ao rejeitar, regista em admin_audit (append-only, 0053).
--
-- Não muda: a aprovação do negócio continua a ser admin_decide_business (0022) e só negócios
-- aprovados publicam atividades. Ligar a aprovação do negócio a uma prova aprovada fica
-- [DECIDIR] (ver docs/security/propostas/0084_business_proof.md).
--
-- Idempotente: IF NOT EXISTS / CREATE OR REPLACE / ON CONFLICT / políticas só se faltarem.
-- Reverter (só sem dados reais): DROP FUNCTION public.admin_decide_business_document(uuid, text, text);
--   DROP TABLE public.business_documents; apagar as 3 políticas "Business proofs …" de
--   storage.objects; DELETE FROM storage.buckets WHERE id = 'business-proofs' (com o bucket vazio).
-- =====================================================================================

-- 1) Tabela -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.business_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses (id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN (
    'license',               -- alvará / licença de atividade
    'commercial_registry',   -- certidão de registo comercial
    'nuit',                  -- NUIT
    'association_letter',    -- carta da associação (negócio comunitário informal)
    'community_leader_letter', -- carta do líder comunitário (idem)
    'site_photo'             -- fotografia do local (acompanha uma das cartas)
  )),
  storage_path text NOT NULL UNIQUE
    CHECK (storage_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}$'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reason text CHECK (reason IS NULL OR char_length(reason) <= 500),
  decided_by uuid REFERENCES auth.users (id),
  decided_at timestamptz,
  created_by uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT business_documents_reject_reason
    CHECK (status <> 'rejected' OR nullif(btrim(reason), '') IS NOT NULL),
  CONSTRAINT business_documents_decision
    CHECK ((status = 'pending') = (decided_at IS NULL AND decided_by IS NULL))
);
CREATE INDEX IF NOT EXISTS business_documents_business_idx
  ON public.business_documents (business_id, created_at DESC);
CREATE INDEX IF NOT EXISTS business_documents_pending_idx
  ON public.business_documents (created_at) WHERE status = 'pending';

ALTER TABLE public.business_documents ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.business_documents FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.business_documents TO authenticated;

DROP POLICY IF EXISTS "Business documents read own or admin" ON public.business_documents;
CREATE POLICY "Business documents read own or admin" ON public.business_documents
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin'::public.app_role)
    OR EXISTS (SELECT 1 FROM public.businesses b
                WHERE b.id = business_documents.business_id AND b.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "Business documents owner sends pending" ON public.business_documents;
CREATE POLICY "Business documents owner sends pending" ON public.business_documents
  FOR INSERT TO authenticated
  WITH CHECK (
    status = 'pending'
    AND reason IS NULL AND decided_by IS NULL AND decided_at IS NULL
    AND created_by = auth.uid()
    AND storage_path LIKE auth.uid()::text || '/' || business_id::text || '/%'
    AND EXISTS (SELECT 1 FROM public.businesses b
                 WHERE b.id = business_documents.business_id AND b.owner_id = auth.uid())
  );
-- Sem políticas de UPDATE/DELETE: as decisões passam só pela função abaixo.

-- 2) Bucket privado ---------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'business-proofs', 'business-proofs', false, 5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
                  AND policyname = 'Business proofs upload own business folder') THEN
    CREATE POLICY "Business proofs upload own business folder"
      ON storage.objects FOR INSERT TO authenticated
      WITH CHECK (
        bucket_id = 'business-proofs'
        AND (storage.foldername(name))[1] = auth.uid()::text
        AND EXISTS (SELECT 1 FROM public.businesses b
                     WHERE b.id::text = (storage.foldername(name))[2] AND b.owner_id = auth.uid())
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
                  AND policyname = 'Business proofs read own or admin') THEN
    CREATE POLICY "Business proofs read own or admin"
      ON storage.objects FOR SELECT TO authenticated
      USING (
        bucket_id = 'business-proofs'
        AND ((storage.foldername(name))[1] = auth.uid()::text
             OR public.has_role(auth.uid(), 'admin'::public.app_role))
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
                  AND policyname = 'Business proofs admin delete') THEN
    CREATE POLICY "Business proofs admin delete"
      ON storage.objects FOR DELETE TO authenticated
      USING (bucket_id = 'business-proofs' AND public.has_role(auth.uid(), 'admin'::public.app_role));
  END IF;
END $$;

-- 3) Decisão do admin (com auditoria) ----------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_decide_business_document(
  _id uuid, _decision text, _reason text DEFAULT NULL
)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  d public.business_documents%ROWTYPE;
  clean_reason text := nullif(btrim(coalesce(_reason, '')), '');
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  IF _decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'INVALID_DECISION';
  END IF;
  IF _decision = 'rejected' AND clean_reason IS NULL THEN
    RAISE EXCEPTION 'REASON_REQUIRED';
  END IF;

  SELECT * INTO d FROM public.business_documents WHERE id = _id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;
  IF d.status <> 'pending' THEN RAISE EXCEPTION 'ALREADY_DECIDED'; END IF;

  UPDATE public.business_documents
     SET status = _decision, reason = clean_reason, decided_by = auth.uid(), decided_at = now()
   WHERE id = _id;

  INSERT INTO public.admin_audit (actor_id, action, entity, entity_id, before, after, reason)
  VALUES (
    auth.uid(), 'business_document_decision', 'business_documents', _id::text,
    jsonb_build_object('status', d.status, 'business_id', d.business_id, 'kind', d.kind),
    jsonb_build_object('status', _decision, 'business_id', d.business_id, 'kind', d.kind),
    clean_reason
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_decide_business_document(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_decide_business_document(uuid, text, text) TO authenticated;
