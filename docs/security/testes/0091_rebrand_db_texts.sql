-- =====================================================================================
-- Guião de teste da PROPOSTA 0091 — rebranding dos textos da BD (FAQ e notificações)
-- -------------------------------------------------------------------------------------
-- PASSO 0 (só leitura, ANTES):
--   SELECT count(*) FROM public.assistant_faq_entries
--    WHERE concat_ws(' ', question_pt, question_en, answer_pt, answer_en) ~* 'ekaya';   -- 18 em 17/12/2026
--   SELECT count(*) FROM public.assistant_faq_versions WHERE reason LIKE '0091:%';     -- 0
--
-- Como correr: BEGIN; colar docs/security/propostas/0091_rebrand_db_texts.sql; colar o bloco DO;
-- ROLLBACK;   Termina SEMPRE com TEST_0091_ROLLBACK.
--
-- Casos:
--   F1  nenhuma pergunta/resposta da FAQ tem "EKAYA"/"Ekaya"                         → [F1 OK]
--   F2  cada entrada alterada tem a versão anterior em assistant_faq_versions         → [F2 OK]
--   F3  as entradas alteradas subiram de versão e dizem "Rovuma GO"                   → [F3 OK]
--   N1  as três funções já não escrevem o nome antigo e escrevem "Rovuma GO"           → [N1 OK]
--   G1  grants das três funções iguais aos de antes (anon sem EXECUTE)                → [G1 OK]
--   T1  o trigger businesses_notify_decision continua ligado a businesses             → [T1 OK]
-- Confirmar no fim: as contagens do PASSO 0 não mudaram.
-- =====================================================================================
DO $$
DECLARE
  r text := '';
  n int;
  m int;
BEGIN
  SELECT count(*) INTO n FROM public.assistant_faq_entries
   WHERE concat_ws(' ', question_pt, question_en, answer_pt, answer_en) ~* 'ekaya';
  r := r || CASE WHEN n = 0 THEN '[F1 OK] ' ELSE '[F1 ERRO ' || n || '] ' END;

  SELECT count(*) INTO n FROM public.assistant_faq_versions WHERE reason LIKE '0091:%';
  SELECT count(*) INTO m FROM public.assistant_faq_versions v
    JOIN public.assistant_faq_entries e ON e.id = v.entry_id
   WHERE v.reason LIKE '0091:%' AND (v.snapshot ->> 'version')::int = e.version - 1;
  r := r || CASE WHEN n > 0 AND n = m THEN '[F2 OK ' || n || '] ' ELSE '[F2 ERRO ' || n || '/' || m || '] ' END;

  SELECT count(*) INTO n FROM public.assistant_faq_versions v
    JOIN public.assistant_faq_entries e ON e.id = v.entry_id
   WHERE v.reason LIKE '0091:%'
     AND concat_ws(' ', e.question_pt, e.question_en, e.answer_pt, e.answer_en) LIKE '%Rovuma GO%';
  r := r || CASE WHEN n = m THEN '[F3 OK] ' ELSE '[F3 ERRO ' || n || '/' || m || '] ' END;

  SELECT count(*) INTO n FROM pg_proc p JOIN pg_namespace s ON s.oid = p.pronamespace
   WHERE s.nspname = 'public'
     AND p.proname IN ('admin_assign_business_owner', 'businesses_notify_decision', 'claim_business_invite')
     AND pg_get_functiondef(p.oid) LIKE '%Rovuma GO%'
     AND pg_get_functiondef(p.oid) !~ '(EKAYA|Ekaya)';
  r := r || CASE WHEN n = 3 THEN '[N1 OK] ' ELSE '[N1 ERRO ' || n || '/3] ' END;

  SELECT count(*) INTO n FROM pg_proc p JOIN pg_namespace s ON s.oid = p.pronamespace
   WHERE s.nspname = 'public'
     AND p.proname IN ('admin_assign_business_owner', 'claim_business_invite')
     AND has_function_privilege('anon', p.oid, 'EXECUTE');
  r := r || CASE WHEN n = 0 THEN '[G1 OK] ' ELSE '[G1 ERRO anon executa ' || n || '] ' END;

  SELECT count(*) INTO n FROM pg_trigger t
   WHERE t.tgrelid = 'public.businesses'::regclass AND NOT t.tgisinternal
     AND t.tgfoid = 'public.businesses_notify_decision()'::regprocedure;
  r := r || CASE WHEN n >= 1 THEN '[T1 OK] ' ELSE '[T1 ERRO sem trigger] ' END;

  RAISE EXCEPTION 'TEST_0091_ROLLBACK %', r;
END $$;
