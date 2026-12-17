-- =====================================================================================
-- Guião de teste da PROPOSTA 0094 — pagamentos Stripe (modo de teste)
-- -------------------------------------------------------------------------------------
-- PASSO 0 (só leitura, ANTES): SELECT to_regclass('public.payments');   -- esperado: NULL
--
-- Como correr: o bloco DO abaixo, com a proposta embrulhada dentro (EXECUTE), termina SEMPRE com
-- TEST_0094_ROLLBACK, por isso nada fica gravado. Depois, confirmar por leitura que as tabelas não
-- existem e que não ficou nenhuma reserva com código T0094%.
--
-- Fixtures (só dentro desta transação): sem atividades ativas em produção, a atividade e as duas
-- reservas de teste são criadas com os triggers de experiences/bookings desligados nesta transação
-- (ALTER TABLE … DISABLE TRIGGER USER, desfeito pelo ROLLBACK), no negócio de teste interno.
--
-- Casos:
--   C1  turista inicia o pagamento de uma reserva confirmada         → valor do instantâneo [C1 OK]
--   C2  inicia outra vez                                             → mesmo pagamento [C2 OK]
--   C3  moeda eur                                                    → PAYMENT_CURRENCY_NOT_CONFIGURED [C3 OK]
--   C4  dono do negócio tenta iniciar o pagamento da reserva         → BOOKING_NOT_FOUND [C4 OK]
--   C5  dono do negócio lê o pagamento da sua reserva                → 1 linha [C5 OK]
--   C6  turista chama payment_attach_session / stripe_apply_event    → recusa [C6 OK]
--   C7  turista altera o pagamento diretamente                       → recusa [C7 OK]
--   S1  service role liga a sessão Checkout                          → [S1 OK]
--   E1  evento paid com valor certo                                  → paid [E1 OK]
--   E2  mesmo evento outra vez                                       → duplicate [E2 OK]
--   E3  evento expired depois de pago                                → stale, continua paid [E3 OK]
--   E4  turista tenta novo pagamento da reserva paga                 → PAYMENT_ALREADY_STARTED [E4 OK]
--   E5  reembolso parcial e depois total                             → partially_refunded, refunded [E5 OK]
--   M1  evento paid com valor diferente (2.ª reserva)                → mismatch, nunca paid [M1 OK]
--   U1  evento de uma sessão desconhecida                            → unknown_payment [U1 OK]
--   A1  visitante (anon) não lê pagamentos                           → recusa [A1 OK]
-- Utilizadores escolhidos pelo papel (contas internas), sem emails.
-- =====================================================================================
DO $$
DECLARE
  r text := '';
  tourist uuid;
  owner uuid;
  biz uuid;
  exp uuid;
  bk uuid;
  bk2 uuid;
  pid uuid;
  pid2 uuid;
  st record;
  res text;
  n int;
  ok boolean;
  v int;
BEGIN
  SELECT ur.user_id INTO tourist FROM public.user_roles ur JOIN public.profiles p ON p.id = ur.user_id
   WHERE ur.role = 'tourist' AND p.is_internal AND p.deleted_at IS NULL ORDER BY p.created_at LIMIT 1;
  SELECT b.id, b.owner_id INTO biz, owner FROM public.businesses b JOIN public.profiles p ON p.id = b.owner_id
   WHERE p.is_internal AND b.owner_id <> tourist ORDER BY b.created_at LIMIT 1;
  SELECT max(version) INTO v FROM public.commercial_configs;
  IF tourist IS NULL OR biz IS NULL THEN RAISE EXCEPTION 'TEST_0094_ROLLBACK [NOT RUN: users]'; END IF;

  -- Fixtures
  ALTER TABLE public.experiences DISABLE TRIGGER USER;
  ALTER TABLE public.bookings DISABLE TRIGGER USER;
  INSERT INTO public.experiences (business_id, title_pt, title_en, price_mzn, active)
  VALUES (biz, 'TESTE 0094', 'TEST 0094', 1500, false) RETURNING id INTO exp;
  INSERT INTO public.bookings (code, experience_id, customer_id, business_id, date, "time", people,
                               customer_name, total_mzn, status)
  VALUES ('T0094A', exp, tourist, biz, current_date + 7, '10:00', 1, 'Teste', 1500, 'confirmed')
  RETURNING id INTO bk;
  INSERT INTO public.bookings (code, experience_id, customer_id, business_id, date, "time", people,
                               customer_name, total_mzn, status)
  VALUES ('T0094B', exp, tourist, biz, current_date + 8, '10:00', 1, 'Teste', 1500, 'confirmed')
  RETURNING id INTO bk2;
  ALTER TABLE public.bookings ENABLE TRIGGER USER;
  ALTER TABLE public.experiences ENABLE TRIGGER USER;
  INSERT INTO public.booking_commission_snapshots (booking_id, business_id, config_version, founder,
    gross_cents, commission_bp, commission_cents, provider_fee_bp, provider_fee_cents, net_cents)
  VALUES (bk, biz, v, false, 150000, 1000, 15000, 0, 0, 135000),
         (bk2, biz, v, false, 150000, 1000, 15000, 0, 0, 135000);

  -- C1, C2, C3 (tourist)
  PERFORM set_config('request.jwt.claims', json_build_object('sub', tourist, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  SELECT * INTO st FROM public.payment_start_checkout(bk, 'mzn');
  pid := st.payment_id;
  r := r || CASE WHEN st.amount_cents = 150000 AND st.commission_cents = 15000 AND st.currency = 'mzn'
                      AND st.product_en = 'TEST 0094' THEN '[C1 OK] ' ELSE '[C1 FAIL] ' END;
  SELECT * INTO st FROM public.payment_start_checkout(bk, 'mzn');
  r := r || CASE WHEN st.payment_id = pid THEN '[C2 OK] ' ELSE '[C2 FAIL] ' END;
  ok := false;
  BEGIN PERFORM public.payment_start_checkout(bk, 'eur');
  EXCEPTION WHEN OTHERS THEN ok := SQLERRM = 'PAYMENT_CURRENCY_NOT_CONFIGURED'; END;
  r := r || CASE WHEN ok THEN '[C3 OK] ' ELSE '[C3 FAIL] ' END;

  -- C6, C7
  ok := true;
  BEGIN PERFORM public.payment_attach_session(pid, 'cs_test_abc'); ok := false;
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM public.stripe_apply_event('evt_x1', 't', 'paid', 'cs_test_abc', null, 150000, 'mzn', null); ok := false;
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  r := r || CASE WHEN ok THEN '[C6 OK] ' ELSE '[C6 FAIL] ' END;
  ok := false;
  BEGIN UPDATE public.payments SET status = 'paid' WHERE id = pid;
  EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  r := r || CASE WHEN ok THEN '[C7 OK] ' ELSE '[C7 FAIL] ' END;

  -- C4, C5 (business owner)
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', owner, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  ok := false;
  BEGIN PERFORM public.payment_start_checkout(bk, 'mzn');
  EXCEPTION WHEN OTHERS THEN ok := SQLERRM = 'BOOKING_NOT_FOUND'; END;
  r := r || CASE WHEN ok THEN '[C4 OK] ' ELSE '[C4 FAIL] ' END;
  SELECT count(*) INTO n FROM public.payments WHERE id = pid;
  r := r || CASE WHEN n = 1 THEN '[C5 OK] ' ELSE '[C5 FAIL ' || n || '] ' END;

  -- S1, E1..E3, E5, U1 (service role = server webhook)
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);
  SET LOCAL ROLE service_role;
  ok := public.payment_attach_session(pid, 'cs_test_abc');
  r := r || CASE WHEN ok THEN '[S1 OK] ' ELSE '[S1 FAIL] ' END;
  res := public.stripe_apply_event('evt_t1', 'checkout.session.completed', 'paid', 'cs_test_abc', 'pi_test1', 150000, 'mzn', null);
  SELECT count(*) INTO n FROM public.payments WHERE id = pid AND status = 'paid' AND paid_at IS NOT NULL AND payment_intent_id = 'pi_test1';
  r := r || CASE WHEN res = 'applied' AND n = 1 THEN '[E1 OK] ' ELSE '[E1 FAIL ' || res || '] ' END;
  res := public.stripe_apply_event('evt_t1', 'checkout.session.completed', 'paid', 'cs_test_abc', 'pi_test1', 150000, 'mzn', null);
  r := r || CASE WHEN res = 'duplicate' THEN '[E2 OK] ' ELSE '[E2 FAIL ' || res || '] ' END;
  res := public.stripe_apply_event('evt_t2', 'checkout.session.expired', 'expired', 'cs_test_abc', null, 150000, 'mzn', null);
  SELECT count(*) INTO n FROM public.payments WHERE id = pid AND status = 'paid';
  r := r || CASE WHEN res = 'stale' AND n = 1 THEN '[E3 OK] ' ELSE '[E3 FAIL ' || res || '] ' END;
  res := public.stripe_apply_event('evt_t3', 'charge.refunded', 'refunded', null, 'pi_test1', 150000, 'mzn', 50000);
  SELECT count(*) INTO n FROM public.payments WHERE id = pid AND status = 'partially_refunded' AND refunded_cents = 50000;
  ok := res = 'applied' AND n = 1;
  res := public.stripe_apply_event('evt_t4', 'charge.refunded', 'refunded', null, 'pi_test1', 150000, 'mzn', 150000);
  SELECT count(*) INTO n FROM public.payments WHERE id = pid AND status = 'refunded' AND refunded_cents = 150000;
  r := r || CASE WHEN ok AND res = 'applied' AND n = 1 THEN '[E5 OK] ' ELSE '[E5 FAIL ' || res || '] ' END;
  res := public.stripe_apply_event('evt_t5', 'checkout.session.completed', 'paid', 'cs_test_zzz', null, 150000, 'mzn', null);
  r := r || CASE WHEN res = 'unknown_payment' THEN '[U1 OK] ' ELSE '[U1 FAIL ' || res || '] ' END;

  -- E4, M1 (tourist again, then service role)
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', tourist, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  ok := false;
  BEGIN PERFORM public.payment_start_checkout(bk, 'mzn');
  EXCEPTION WHEN OTHERS THEN ok := SQLERRM = 'PAYMENT_ALREADY_STARTED'; END;
  r := r || CASE WHEN ok THEN '[E4 OK] ' ELSE '[E4 FAIL] ' END;
  SELECT payment_id INTO pid2 FROM public.payment_start_checkout(bk2, 'mzn');
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);
  SET LOCAL ROLE service_role;
  PERFORM public.payment_attach_session(pid2, 'cs_test_def');
  res := public.stripe_apply_event('evt_t6', 'checkout.session.completed', 'paid', 'cs_test_def', 'pi_test2', 100, 'mzn', null);
  SELECT count(*) INTO n FROM public.payments WHERE id = pid2 AND status = 'mismatch' AND paid_at IS NULL;
  r := r || CASE WHEN res = 'mismatch' AND n = 1 THEN '[M1 OK] ' ELSE '[M1 FAIL ' || res || '] ' END;

  -- A1
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '{"role":"anon"}', true);
  SET LOCAL ROLE anon;
  ok := false;
  BEGIN SELECT count(*) INTO n FROM public.payments;
  EXCEPTION WHEN insufficient_privilege THEN ok := true; END;
  r := r || CASE WHEN ok THEN '[A1 OK]' ELSE '[A1 FAIL]' END;

  RAISE EXCEPTION 'TEST_0094_ROLLBACK %', r;
END $$;
