-- =====================================================================================
-- Feedback da plataforma (0089)
-- -------------------------------------------------------------------------------------
-- O que testa:
--   * o visitante (anon) não lê nem escreve, nem chama a função;
--   * um turista envia feedback pela função, lê só o seu e não escreve direto na tabela;
--   * validações: avaliação 0–5, justificação obrigatória, limite de 3 por 24 h;
--   * o admin só lê o feedback de todos com 2FA (aal2).
-- Como correr: colar inteiro no SQL da Lovable Cloud (query_database), DEPOIS da 0089.
-- Resultado esperado: erro TEST_FEEDBACK_ROLLBACK com [… PASS …]. Tudo é revertido.
-- =====================================================================================
DO $$
DECLARE
  r text := ''; n int;
  adm uuid := (SELECT user_id FROM public.user_roles WHERE role = 'admin' ORDER BY user_id LIMIT 1);
  tour uuid := (SELECT ur.user_id FROM public.user_roles ur WHERE ur.role = 'tourist'
     AND NOT EXISTS (SELECT 1 FROM public.user_roles a WHERE a.user_id = ur.user_id AND a.role <> 'tourist')
     ORDER BY ur.user_id LIMIT 1);
  other uuid := (SELECT ur.user_id FROM public.user_roles ur WHERE ur.role = 'tourist' AND ur.user_id <> tour
     ORDER BY ur.user_id LIMIT 1);
BEGIN
  -- Visitor
  PERFORM set_config('request.jwt.claims', '{"role":"anon"}', true);
  SET LOCAL ROLE anon;
  BEGIN PERFORM count(*) FROM public.platform_feedback; r := r || ' A-anon-read:FAIL';
  EXCEPTION WHEN insufficient_privilege THEN r := r || ' A-anon-read:PASS'; END;
  BEGIN PERFORM public.submit_platform_feedback(5, 'muito bom', '/', 'pt'); r := r || ' A-anon-submit:FAIL';
  EXCEPTION WHEN insufficient_privilege THEN r := r || ' A-anon-submit:PASS'; END;
  RESET ROLE;

  -- Someone else's feedback, to check isolation
  INSERT INTO public.platform_feedback (user_id, rating, comment, lang) VALUES (other, 2, 'de outra pessoa', 'pt');

  -- Tourist
  PERFORM set_config('request.jwt.claims', json_build_object('sub', tour, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  PERFORM public.submit_platform_feedback(0, '  zero estrelas, justificado  ', '/map', 'pt');
  PERFORM public.submit_platform_feedback(5, 'cinco estrelas', '/', 'en');
  SELECT count(*) INTO n FROM public.platform_feedback;
  r := r || CASE WHEN n = 2 THEN ' B-reads-own-only:PASS' ELSE ' B-reads-own-only:FAIL(' || n || ')' END;
  SELECT count(*) INTO n FROM public.platform_feedback WHERE comment = 'zero estrelas, justificado' AND rating = 0;
  r := r || CASE WHEN n = 1 THEN ' B-trim-and-zero:PASS' ELSE ' B-trim-and-zero:FAIL' END;
  BEGIN INSERT INTO public.platform_feedback (user_id, rating, comment, lang) VALUES (tour, 5, 'direto', 'pt');
    r := r || ' B-direct-insert:FAIL';
  EXCEPTION WHEN insufficient_privilege THEN r := r || ' B-direct-insert:PASS'; END;
  BEGIN UPDATE public.platform_feedback SET rating = 1; r := r || ' B-update:FAIL';
  EXCEPTION WHEN insufficient_privilege THEN r := r || ' B-update:PASS'; END;
  BEGIN PERFORM public.submit_platform_feedback(6, 'seis', '/', 'pt'); r := r || ' C-rating-6:FAIL';
  EXCEPTION WHEN raise_exception THEN r := r || CASE WHEN SQLERRM = 'FEEDBACK_INVALID_RATING' THEN ' C-rating-6:PASS' ELSE ' C-rating-6:FAIL(' || SQLERRM || ')' END; END;
  BEGIN PERFORM public.submit_platform_feedback(3, '  ', '/', 'pt'); r := r || ' C-comment:FAIL';
  EXCEPTION WHEN raise_exception THEN r := r || CASE WHEN SQLERRM = 'FEEDBACK_COMMENT_REQUIRED' THEN ' C-comment:PASS' ELSE ' C-comment:FAIL(' || SQLERRM || ')' END; END;
  PERFORM public.submit_platform_feedback(3, 'terceiro', '/', 'pt');
  BEGIN PERFORM public.submit_platform_feedback(4, 'quarto', '/', 'pt'); r := r || ' C-limit:FAIL';
  EXCEPTION WHEN raise_exception THEN r := r || CASE WHEN SQLERRM = 'FEEDBACK_LIMIT' THEN ' C-limit:PASS' ELSE ' C-limit:FAIL(' || SQLERRM || ')' END; END;
  RESET ROLE;

  -- Admin without and with 2FA
  PERFORM set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO n FROM public.platform_feedback WHERE user_id IN (tour, other);
  r := r || CASE WHEN n = 0 THEN ' D-admin-aal1-blocked:PASS' ELSE ' D-admin-aal1-blocked:FAIL(' || n || ')' END;
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO n FROM public.platform_feedback WHERE user_id IN (tour, other);
  r := r || CASE WHEN n = 4 THEN ' D-admin-aal2-reads-all:PASS' ELSE ' D-admin-aal2-reads-all:FAIL(' || n || ')' END;
  RESET ROLE;

  RAISE EXCEPTION 'TEST_FEEDBACK_ROLLBACK [%]', r;
END $$;
