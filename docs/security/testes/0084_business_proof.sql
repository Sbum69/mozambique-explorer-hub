-- =====================================================================================
-- Guião de teste da PROPOSTA 0084 — prova de que é negócio
-- -------------------------------------------------------------------------------------
-- PASSO 0 (só leitura, ANTES de aplicar):
--   SELECT to_regclass('public.business_documents');                 -- esperado: NULL
--   SELECT id FROM storage.buckets WHERE id = 'business-proofs';      -- esperado: 0 linhas
--   SELECT count(*) FROM public.admin_audit;                          -- guardar (igual no fim)
--
-- Como correr (tudo numa transação, nada fica gravado):
--   BEGIN;
--   -- colar docs/security/propostas/0084_business_proof.sql
--   -- colar o bloco DO abaixo
--   ROLLBACK;
-- O bloco termina SEMPRE com TEST_0084_ROLLBACK (e o ROLLBACK desfaz a proposta).
--
-- Casos:
--   B1  bucket privado, 5 MB, só imagem e PDF                           → [B1 OK]
--   D1  dono envia prova pending do seu negócio                         → [D1 OK]
--   D2  dono envia prova já "approved"                                  → recusa [D2 OK]
--   D3  dono envia prova para um negócio que não é seu                  → recusa [D3 OK]
--   D4  dono tenta alterar a prova (UPDATE)                             → recusa [D4 OK]
--   D5  outro utilizador autenticado não vê a prova                     → [D5 OK]
--   D6  visitante (anon) não lê a tabela                                → [D6 OK]
--   D7  dono chama a função do admin                                    → FORBIDDEN [D7 OK]
--   D8  admin sem 2FA (aal1) chama a função                             → FORBIDDEN [D8 OK]
--   D9  admin aal2 rejeita sem motivo                                   → REASON_REQUIRED [D9 OK]
--   D10 admin aal2 rejeita com motivo; fica rejected + linha em admin_audit → [D10 OK]
--   D11 segunda decisão sobre a mesma prova                             → ALREADY_DECIDED [D11 OK]
-- Utilizadores escolhidos pelo papel (sem emails). Sem negócio com dono, outro utilizador ou
-- admin, os casos ficam NÃO CORRIDOS.
-- =====================================================================================
DO $$
DECLARE
  r text := '';
  biz uuid;
  owner uuid;
  other_biz uuid;
  stranger uuid;
  admin_id uuid;
  doc uuid;
  n int;
BEGIN
  SELECT b.id, b.owner_id INTO biz, owner FROM public.businesses b
   WHERE b.owner_id IS NOT NULL ORDER BY b.created_at LIMIT 1;
  SELECT b.id INTO other_biz FROM public.businesses b
   WHERE b.owner_id IS DISTINCT FROM owner ORDER BY b.created_at LIMIT 1;
  SELECT ur.user_id INTO stranger FROM public.user_roles ur
   WHERE ur.role = 'tourist' AND ur.user_id <> owner LIMIT 1;
  SELECT ur.user_id INTO admin_id FROM public.user_roles ur WHERE ur.role = 'admin' LIMIT 1;
  IF biz IS NULL OR other_biz IS NULL OR stranger IS NULL OR admin_id IS NULL THEN
    RAISE EXCEPTION 'TEST_0084_ROLLBACK [NÃO CORRIDO: falta negócio com dono, outro negócio, turista ou admin]';
  END IF;

  -- B1
  SELECT count(*) INTO n FROM storage.buckets
   WHERE id = 'business-proofs' AND public = false AND file_size_limit = 5242880
     AND allowed_mime_types @> ARRAY['application/pdf', 'image/jpeg']
     AND NOT allowed_mime_types && ARRAY['image/svg+xml', 'text/html'];
  r := r || CASE WHEN n = 1 THEN '[B1 OK] ' ELSE '[B1 ERRO] ' END;

  -- Como dono (RLS ativo)
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', owner, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  SET LOCAL ROLE authenticated;

  BEGIN
    INSERT INTO public.business_documents (business_id, kind, storage_path)
    VALUES (biz, 'license', owner::text || '/' || biz::text || '/test-0084.pdf')
    RETURNING id INTO doc;
    r := r || '[D1 OK] ';
  EXCEPTION WHEN OTHERS THEN r := r || '[D1 ERRO ' || SQLERRM || '] '; END;

  BEGIN
    INSERT INTO public.business_documents (business_id, kind, storage_path, status, decided_at, decided_by)
    VALUES (biz, 'nuit', owner::text || '/' || biz::text || '/test-0084-b.pdf', 'approved', now(), owner);
    r := r || '[D2 ERRO aceitou] ';
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN r := r || '[D2 OK] '; END;

  BEGIN
    INSERT INTO public.business_documents (business_id, kind, storage_path)
    VALUES (other_biz, 'nuit', owner::text || '/' || other_biz::text || '/test-0084-c.pdf');
    r := r || '[D3 ERRO aceitou] ';
  EXCEPTION WHEN insufficient_privilege THEN r := r || '[D3 OK] '; END;

  BEGIN
    UPDATE public.business_documents SET status = 'approved' WHERE id = doc;
    r := r || '[D4 ERRO aceitou] ';
  EXCEPTION WHEN insufficient_privilege THEN r := r || '[D4 OK] '; END;

  BEGIN
    PERFORM public.admin_decide_business_document(doc, 'approved', NULL);
    r := r || '[D7 ERRO aceitou] ';
  EXCEPTION WHEN OTHERS THEN
    r := r || CASE WHEN SQLERRM LIKE '%FORBIDDEN%' THEN '[D7 OK] ' ELSE '[D7 ERRO ' || SQLERRM || '] ' END;
  END;

  -- Outro utilizador
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', stranger, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  SELECT count(*) INTO n FROM public.business_documents WHERE id = doc;
  r := r || CASE WHEN n = 0 THEN '[D5 OK] ' ELSE '[D5 ERRO vê a prova] ' END;

  -- Visitante
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  SET LOCAL ROLE anon;
  BEGIN
    SELECT count(*) INTO n FROM public.business_documents;
    r := r || '[D6 ERRO anon leu] ';
  EXCEPTION WHEN insufficient_privilege THEN r := r || '[D6 OK] '; END;

  -- Admin sem 2FA
  RESET ROLE;
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', admin_id, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    PERFORM public.admin_decide_business_document(doc, 'rejected', 'teste');
    r := r || '[D8 ERRO aceitou] ';
  EXCEPTION WHEN OTHERS THEN
    r := r || CASE WHEN SQLERRM LIKE '%FORBIDDEN%' THEN '[D8 OK] ' ELSE '[D8 ERRO ' || SQLERRM || '] ' END;
  END;

  -- Admin com 2FA
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', admin_id, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  BEGIN
    PERFORM public.admin_decide_business_document(doc, 'rejected', '   ');
    r := r || '[D9 ERRO aceitou] ';
  EXCEPTION WHEN OTHERS THEN
    r := r || CASE WHEN SQLERRM LIKE '%REASON_REQUIRED%' THEN '[D9 OK] ' ELSE '[D9 ERRO ' || SQLERRM || '] ' END;
  END;

  BEGIN
    PERFORM public.admin_decide_business_document(doc, 'rejected', 'TEST_0084 documento ilegível');
    SELECT count(*) INTO n FROM public.business_documents
     WHERE id = doc AND status = 'rejected' AND decided_by = admin_id AND decided_at IS NOT NULL;
    IF n = 1 AND EXISTS (SELECT 1 FROM public.admin_audit
                          WHERE entity = 'business_documents' AND entity_id = doc::text
                            AND action = 'business_document_decision' AND actor_id = admin_id) THEN
      r := r || '[D10 OK] ';
    ELSE
      r := r || '[D10 ERRO estado ou auditoria] ';
    END IF;
  EXCEPTION WHEN OTHERS THEN r := r || '[D10 ERRO ' || SQLERRM || '] '; END;

  BEGIN
    PERFORM public.admin_decide_business_document(doc, 'approved', NULL);
    r := r || '[D11 ERRO aceitou] ';
  EXCEPTION WHEN OTHERS THEN
    r := r || CASE WHEN SQLERRM LIKE '%ALREADY_DECIDED%' THEN '[D11 OK] ' ELSE '[D11 ERRO ' || SQLERRM || '] ' END;
  END;

  RESET ROLE;
  RAISE EXCEPTION 'TEST_0084_ROLLBACK %', r;
END $$;

ROLLBACK;

-- Depois (só leitura): confirmar que não ficou nada.
--   SELECT to_regclass('public.business_documents');               -- NULL (proposta revertida)
--   SELECT count(*) FROM public.admin_audit;                        -- igual ao PASSO 0
