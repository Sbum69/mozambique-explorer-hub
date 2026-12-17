-- =====================================================================================
-- Guião de teste da PROPOSTA 0092 — versão legal Rovuma GO
-- -------------------------------------------------------------------------------------
-- Como correr: trocar 'AAAA-MM-DD' na proposta por uma data de teste (p. ex. a de hoje); BEGIN;
-- colar a proposta; colar o bloco DO; ROLLBACK. Termina SEMPRE com TEST_0092_ROLLBACK.
--
-- Casos:
--   V1  current_legal_versions() devolve a versão nova (diferente de 2026-11-23)      → [V1 OK]
--   A1  anon continua sem EXECUTE em current_legal_versions                          → [A1 OK]
--   G1  turista com aceitação 2026-11-23 NÃO tem a versão nova (o gate vai pedir)     → [G1 OK]
--   P1  accept_legal_documents com 2026-11-23 → LEGAL_VERSION_MISMATCH               → [P1 OK]
--   P2  accept_legal_documents com a versão nova grava 2 linhas (source = prompt)     → [P2 OK]
--   H1  a aceitação 2026-11-23 continua guardada (histórico)                         → [H1 OK]
-- =====================================================================================
DO $$
DECLARE
  r text := '';
  n int;
  v jsonb;
  nova text;
  tour uuid;
BEGIN
  -- Read here, not in DECLARE: the proposal runs first in the same transaction.
  v := public.current_legal_versions();
  nova := v ->> 'terms';
  tour := (SELECT a.user_id FROM public.legal_acceptances a
             JOIN public.user_roles ur ON ur.user_id = a.user_id AND ur.role = 'tourist'
            WHERE a.document = 'terms' AND a.version = '2026-11-23'
            ORDER BY a.user_id LIMIT 1);
  r := r || CASE WHEN nova <> '2026-11-23' AND v ->> 'privacy' = nova
                 THEN '[V1 OK ' || nova || '] ' ELSE '[V1 ERRO ' || v::text || '] ' END;

  PERFORM set_config('request.jwt.claims', '{"role":"anon"}', true);
  SET LOCAL ROLE anon;
  BEGIN PERFORM public.current_legal_versions(); r := r || '[A1 ERRO executou] ';
  EXCEPTION WHEN insufficient_privilege THEN r := r || '[A1 OK] '; END;
  RESET ROLE;

  IF tour IS NULL THEN
    RAISE EXCEPTION 'TEST_0092_ROLLBACK % [G1/P1/P2/H1 NÃO CORRIDOS: nenhum turista com aceitação 2026-11-23]', r;
  END IF;

  SELECT count(*) INTO n FROM public.legal_acceptances WHERE user_id = tour AND version = nova;
  r := r || CASE WHEN n = 0 THEN '[G1 OK] ' ELSE '[G1 ERRO ' || n || '] ' END;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', tour, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    PERFORM public.accept_legal_documents('2026-11-23', '2026-11-23');
    r := r || '[P1 ERRO aceitou] ';
  EXCEPTION WHEN OTHERS THEN
    r := r || CASE WHEN SQLERRM = 'LEGAL_VERSION_MISMATCH' THEN '[P1 OK] ' ELSE '[P1 ERRO ' || SQLERRM || '] ' END;
  END;
  PERFORM public.accept_legal_documents(nova, nova);
  RESET ROLE;

  SELECT count(*) INTO n FROM public.legal_acceptances
   WHERE user_id = tour AND version = nova AND source = 'prompt';
  r := r || CASE WHEN n = 2 THEN '[P2 OK] ' ELSE '[P2 ERRO ' || n || '] ' END;
  SELECT count(*) INTO n FROM public.legal_acceptances WHERE user_id = tour AND version = '2026-11-23';
  r := r || CASE WHEN n >= 1 THEN '[H1 OK] ' ELSE '[H1 ERRO] ' END;

  RAISE EXCEPTION 'TEST_0092_ROLLBACK %', r;
END $$;
