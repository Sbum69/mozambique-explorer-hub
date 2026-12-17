-- =====================================================================================
-- Guião de teste da PROPOSTA 0093 — dispositivos para notificações push
-- -------------------------------------------------------------------------------------
-- PASSO 0 (só leitura, ANTES): SELECT to_regclass('public.push_devices');   -- esperado: NULL
--
-- Como correr: o bloco DO abaixo, com a proposta embrulhada dentro (EXECUTE), termina SEMPRE com
-- TEST_0093_ROLLBACK, por isso nada fica gravado. Depois, confirmar por leitura que
-- to_regclass('public.push_devices') continua NULL.
--
-- Casos:
--   P1  turista regista um token android                                 → 1 linha [P1 OK]
--   P2  regista o mesmo token outra vez                                  → continua 1 linha [P2 OK]
--   P3  plataforma inválida / token curto                                → recusa [P3 OK]
--   P4  outro utilizador não vê o dispositivo do turista                 → 0 linhas [P4 OK]
--   P5  INSERT direto na tabela                                          → recusa [P5 OK]
--   P6  visitante (anon) não lê a tabela                                 → recusa [P6 OK]
--   P7  outro utilizador regista o mesmo token (mesmo telemóvel)         → passa para ele [P7 OK]
--   P8  11 tokens do mesmo utilizador                                    → ficam 10 [P8 OK]
--   P9  unregister apaga só o seu token                                  → [P9 OK]
--   P10 conta anonimizada (profiles.deleted_at)                          → dispositivos apagados [P10 OK]
-- Utilizadores escolhidos pelo papel (contas internas), sem emails.
-- =====================================================================================
DO $$
DECLARE
  r text := '';
  tourist uuid;
  other uuid;
  n int;
  i int;
  ok boolean;
BEGIN
  SELECT ur.user_id INTO tourist FROM public.user_roles ur JOIN public.profiles p ON p.id = ur.user_id
   WHERE ur.role = 'tourist' AND p.is_internal AND p.deleted_at IS NULL ORDER BY p.created_at LIMIT 1;
  SELECT ur.user_id INTO other FROM public.user_roles ur JOIN public.profiles p ON p.id = ur.user_id
   WHERE ur.role IN ('business_small', 'business_large') AND p.is_internal AND p.deleted_at IS NULL
     AND ur.user_id <> tourist ORDER BY p.created_at LIMIT 1;
  IF tourist IS NULL OR other IS NULL THEN RAISE EXCEPTION 'TEST_0093_ROLLBACK [NOT RUN: users]'; END IF;

  -- P1, P2 (as the tourist)
  PERFORM set_config('request.jwt.claims', json_build_object('sub', tourist, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  PERFORM public.register_push_device('android', 'tok-tourist-aaaaaaaaaaaaaaaa', 'pt');
  SELECT count(*) INTO n FROM public.push_devices;
  r := r || CASE WHEN n = 1 THEN '[P1 OK] ' ELSE '[P1 FAIL ' || n || '] ' END;
  PERFORM public.register_push_device('android', 'tok-tourist-aaaaaaaaaaaaaaaa', 'en');
  SELECT count(*) INTO n FROM public.push_devices;
  r := r || CASE WHEN n = 1 THEN '[P2 OK] ' ELSE '[P2 FAIL ' || n || '] ' END;

  -- P3
  ok := false;
  BEGIN PERFORM public.register_push_device('windows', 'tok-tourist-bbbbbbbbbbbbbbbb', 'pt');
  EXCEPTION WHEN OTHERS THEN ok := SQLERRM = 'PUSH_INVALID_PLATFORM'; END;
  BEGIN PERFORM public.register_push_device('ios', 'short', 'pt'); ok := false;
  EXCEPTION WHEN OTHERS THEN ok := ok AND SQLERRM = 'PUSH_INVALID_TOKEN'; END;
  r := r || CASE WHEN ok THEN '[P3 OK] ' ELSE '[P3 FAIL] ' END;

  -- P5
  ok := false;
  BEGIN
    INSERT INTO public.push_devices (user_id, platform, token) VALUES (tourist, 'ios', 'tok-direct-cccccccccccccccc');
  EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  r := r || CASE WHEN ok THEN '[P5 OK] ' ELSE '[P5 FAIL] ' END;

  -- P4 (as the other user)
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', other, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO n FROM public.push_devices;
  r := r || CASE WHEN n = 0 THEN '[P4 OK] ' ELSE '[P4 FAIL ' || n || '] ' END;

  -- P7
  PERFORM public.register_push_device('android', 'tok-tourist-aaaaaaaaaaaaaaaa', 'pt');
  SELECT count(*) INTO n FROM public.push_devices WHERE token = 'tok-tourist-aaaaaaaaaaaaaaaa';
  r := r || CASE WHEN n = 1 THEN '[P7 OK] ' ELSE '[P7 FAIL ' || n || '] ' END;

  -- P8
  FOR i IN 1..11 LOOP
    PERFORM public.register_push_device('ios', 'tok-other-' || lpad(i::text, 20, '0'), 'pt');
  END LOOP;
  SELECT count(*) INTO n FROM public.push_devices;
  r := r || CASE WHEN n = 10 THEN '[P8 OK] ' ELSE '[P8 FAIL ' || n || '] ' END;

  -- P9
  ok := public.unregister_push_device('tok-other-' || lpad('11', 20, '0'));
  SELECT count(*) INTO n FROM public.push_devices;
  r := r || CASE WHEN ok AND n = 9 THEN '[P9 OK] ' ELSE '[P9 FAIL ' || n || '] ' END;

  -- P6
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '{"role":"anon"}', true);
  SET LOCAL ROLE anon;
  ok := false;
  BEGIN SELECT count(*) INTO n FROM public.push_devices;
  EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  r := r || CASE WHEN ok THEN '[P6 OK] ' ELSE '[P6 FAIL] ' END;

  -- P10 (as the database owner: delete_my_account sets deleted_at the same way)
  RESET ROLE;
  UPDATE public.profiles SET deleted_at = now() WHERE id = other;
  SELECT count(*) INTO n FROM public.push_devices WHERE user_id = other;
  r := r || CASE WHEN n = 0 THEN '[P10 OK]' ELSE '[P10 FAIL ' || n || ']' END;

  RAISE EXCEPTION 'TEST_0093_ROLLBACK %', r;
END $$;
