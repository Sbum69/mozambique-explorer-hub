-- =====================================================================
-- Rovuma GO — 0094 — Pagamentos com cartão (Stripe Checkout, modo de teste)
-- PROPOSTA — não aplicada. Validada em ROLLBACK (docs/security/testes/0094_payments_stripe.sql).
-- Ver docs/PAGAMENTOS.md. Nada cobra enquanto PAYMENTS_ENABLED não for "true" no servidor.
--
-- payments: um pagamento por tentativa de Checkout de uma reserva confirmada. O valor vem do
--   instantâneo da comissão (booking_commission_snapshots.gross_cents), nunca do browser.
-- stripe_events: ids dos eventos já tratados (o Stripe repete webhooks): idempotência.
-- business_stripe_accounts: conta Stripe Connect de um negócio (só se o país for suportado).
-- Escritas só por funções: payment_start_checkout (cliente com sessão) e, com a service role,
-- payment_attach_session e stripe_apply_event (webhook assinado). A reserva só fica paga aqui.
-- O visitante (anon) não tem nenhum grant. Leitura: o cliente vê os seus pagamentos, o dono do
-- negócio os das suas reservas, o administrador (2FA, has_role) todos.
-- =====================================================================

CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings (id) ON DELETE RESTRICT,
  provider text NOT NULL DEFAULT 'stripe' CHECK (provider = 'stripe'),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'processing', 'paid', 'failed', 'expired', 'refunded',
                      'partially_refunded', 'mismatch')),
  amount_cents bigint NOT NULL CHECK (amount_cents > 0),
  currency text NOT NULL CHECK (currency IN ('mzn', 'eur', 'usd')),
  commission_cents bigint NOT NULL DEFAULT 0 CHECK (commission_cents >= 0),
  connect_account text,
  checkout_session_id text UNIQUE,
  payment_intent_id text UNIQUE,
  refunded_cents bigint NOT NULL DEFAULT 0 CHECK (refunded_cents >= 0),
  last_event_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz,
  CHECK (refunded_cents <= amount_cents),
  CHECK (commission_cents < amount_cents)
);
CREATE INDEX payments_booking_idx ON public.payments (booking_id, created_at DESC);
-- At most one live or settled payment per booking (a new attempt only after failed/expired).
CREATE UNIQUE INDEX payments_one_active_per_booking ON public.payments (booking_id)
  WHERE status IN ('pending', 'processing', 'paid', 'partially_refunded', 'refunded', 'mismatch');

CREATE TABLE public.stripe_events (
  event_id text PRIMARY KEY CHECK (event_id ~ '^evt_[A-Za-z0-9]+$'),
  type text NOT NULL,
  payment_id uuid REFERENCES public.payments (id) ON DELETE SET NULL,
  result text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.business_stripe_accounts (
  business_id uuid PRIMARY KEY REFERENCES public.businesses (id) ON DELETE CASCADE,
  stripe_account_id text NOT NULL UNIQUE CHECK (stripe_account_id ~ '^acct_[A-Za-z0-9]+$'),
  country text NOT NULL CHECK (country ~ '^[A-Z]{2}$'),
  charges_enabled boolean NOT NULL DEFAULT false,
  payouts_enabled boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stripe_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_stripe_accounts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.payments FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.stripe_events FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.business_stripe_accounts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.payments TO authenticated;
GRANT SELECT ON public.stripe_events TO authenticated;
GRANT SELECT ON public.business_stripe_accounts TO authenticated;

CREATE POLICY "Customers read their payments" ON public.payments
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND b.customer_id = auth.uid()));
CREATE POLICY "Owners read payments of their bookings" ON public.payments
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.bookings b JOIN public.businesses s ON s.id = b.business_id
                  WHERE b.id = booking_id AND s.owner_id = auth.uid()));
CREATE POLICY "Admins read all payments" ON public.payments
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "Admins read stripe events" ON public.stripe_events
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "Owners read their Stripe account" ON public.business_stripe_accounts
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.businesses s WHERE s.id = business_id AND s.owner_id = auth.uid()));
CREATE POLICY "Admins read Stripe accounts" ON public.business_stripe_accounts
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE OR REPLACE FUNCTION public.payment_start_checkout(_booking_id uuid, _currency text)
 RETURNS TABLE (payment_id uuid, booking_id uuid, booking_code text, amount_cents bigint,
                currency text, product_pt text, product_en text, customer_email text,
                commission_cents bigint, connect_account text, created_at timestamptz)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
#variable_conflict use_column
DECLARE
  uid uuid := auth.uid();
  b public.bookings;
  s public.booking_commission_snapshots;
  p public.payments;
  acct text;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'NOT_AUTHENTICATED'; END IF;
  -- Amounts are in MZN (experiences.price_mzn). Another currency needs a conversion rule that is
  -- not decided yet (docs/PAGAMENTOS.md): refused rather than guessed.
  IF _currency IS DISTINCT FROM 'mzn' THEN RAISE EXCEPTION 'PAYMENT_CURRENCY_NOT_CONFIGURED'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('payment:' || _booking_id::text, 0));
  SELECT * INTO b FROM public.bookings WHERE id = _booking_id;
  IF b.id IS NULL OR b.customer_id IS DISTINCT FROM uid THEN RAISE EXCEPTION 'BOOKING_NOT_FOUND'; END IF;
  IF b.status <> 'confirmed' THEN RAISE EXCEPTION 'BOOKING_NOT_CONFIRMED'; END IF;
  IF b.date < current_date THEN RAISE EXCEPTION 'BOOKING_IN_PAST'; END IF;
  SELECT * INTO s FROM public.booking_commission_snapshots WHERE booking_commission_snapshots.booking_id = b.id;
  IF s.booking_id IS NULL OR s.gross_cents <= 0 THEN RAISE EXCEPTION 'BOOKING_WITHOUT_AMOUNT'; END IF;

  SELECT * INTO p FROM public.payments
   WHERE payments.booking_id = b.id
     AND status IN ('pending', 'processing', 'paid', 'partially_refunded', 'refunded', 'mismatch');
  IF p.id IS NOT NULL AND p.status <> 'pending' THEN RAISE EXCEPTION 'PAYMENT_ALREADY_STARTED'; END IF;
  -- A pending attempt younger than 20 minutes is reused (same Checkout session, idempotency key
  -- checkout:<payment_id>); an older one is expired and a new attempt is created.
  IF p.id IS NOT NULL AND p.created_at < now() - interval '20 minutes' THEN
    UPDATE public.payments SET status = 'expired', updated_at = now() WHERE id = p.id;
    p := NULL;
  END IF;

  SELECT a.stripe_account_id INTO acct FROM public.business_stripe_accounts a
   WHERE a.business_id = b.business_id AND a.charges_enabled;

  IF p.id IS NULL THEN
    INSERT INTO public.payments (booking_id, amount_cents, currency, commission_cents, connect_account)
    VALUES (b.id, s.gross_cents, 'mzn', s.commission_cents, acct)
    RETURNING * INTO p;
  END IF;

  RETURN QUERY
  SELECT p.id, b.id, b.code, p.amount_cents, p.currency,
         coalesce(e.title_pt, b.code), coalesce(e.title_en, e.title_pt, b.code),
         b.customer_email, p.commission_cents, p.connect_account, p.created_at
    FROM (SELECT 1) one
    LEFT JOIN public.experiences e ON e.id = b.experience_id;
END;
$function$;
REVOKE ALL ON FUNCTION public.payment_start_checkout(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.payment_start_checkout(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.payment_attach_session(_payment_id uuid, _session_id text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE n int;
BEGIN
  IF _session_id IS NULL OR _session_id !~ '^cs_(test|live)_[A-Za-z0-9]+$' THEN
    RAISE EXCEPTION 'INVALID_SESSION';
  END IF;
  UPDATE public.payments SET checkout_session_id = _session_id, updated_at = now()
   WHERE id = _payment_id AND status = 'pending'
     AND (checkout_session_id IS NULL OR checkout_session_id = _session_id);
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n > 0;
END;
$function$;
REVOKE ALL ON FUNCTION public.payment_attach_session(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.payment_attach_session(uuid, text) TO service_role;

CREATE OR REPLACE FUNCTION public.stripe_apply_event(
  _event_id text, _type text, _status text, _session_id text, _payment_intent text,
  _amount bigint, _currency text, _refunded bigint)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  p public.payments;
  res text;
  new_status text;
BEGIN
  IF _event_id IS NULL OR _event_id !~ '^evt_[A-Za-z0-9]+$' THEN RAISE EXCEPTION 'INVALID_EVENT'; END IF;
  IF _status NOT IN ('paid', 'processing', 'failed', 'expired', 'refunded') THEN
    RAISE EXCEPTION 'INVALID_STATUS';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('stripe-event:' || _event_id, 0));
  IF EXISTS (SELECT 1 FROM public.stripe_events WHERE event_id = _event_id) THEN
    RETURN 'duplicate';
  END IF;

  IF _session_id IS NOT NULL THEN
    SELECT * INTO p FROM public.payments WHERE checkout_session_id = _session_id FOR UPDATE;
  END IF;
  IF p.id IS NULL AND _payment_intent IS NOT NULL THEN
    SELECT * INTO p FROM public.payments WHERE payment_intent_id = _payment_intent FOR UPDATE;
  END IF;

  IF p.id IS NULL THEN
    res := 'unknown_payment';
  ELSIF _status = 'paid' THEN
    IF _amount IS DISTINCT FROM p.amount_cents OR lower(_currency) IS DISTINCT FROM p.currency THEN
      -- Charged amount differs from the booking: held for the administrator, never "paid".
      UPDATE public.payments SET status = 'mismatch', payment_intent_id = coalesce(_payment_intent, payment_intent_id),
             last_event_id = _event_id, updated_at = now() WHERE id = p.id;
      res := 'mismatch';
    ELSIF p.status IN ('pending', 'processing', 'expired', 'failed') THEN
      UPDATE public.payments SET status = 'paid', paid_at = now(),
             payment_intent_id = coalesce(_payment_intent, payment_intent_id),
             last_event_id = _event_id, updated_at = now() WHERE id = p.id;
      res := 'applied';
    ELSE
      res := 'stale';
    END IF;
  ELSIF _status = 'processing' THEN
    IF p.status = 'pending' THEN
      UPDATE public.payments SET status = 'processing',
             payment_intent_id = coalesce(_payment_intent, payment_intent_id),
             last_event_id = _event_id, updated_at = now() WHERE id = p.id;
      res := 'applied';
    ELSE
      res := 'stale';
    END IF;
  ELSIF _status IN ('failed', 'expired') THEN
    IF p.status IN ('pending', 'processing') THEN
      UPDATE public.payments SET status = _status, last_event_id = _event_id, updated_at = now()
       WHERE id = p.id;
      res := 'applied';
    ELSE
      res := 'stale';
    END IF;
  ELSE -- refunded
    IF p.status IN ('paid', 'partially_refunded', 'refunded') AND _refunded IS NOT NULL AND _refunded > 0 THEN
      new_status := 'partially_refunded';
      IF least(greatest(_refunded, p.refunded_cents), p.amount_cents) >= p.amount_cents THEN
        new_status := 'refunded';
      END IF;
      UPDATE public.payments
         SET refunded_cents = least(greatest(_refunded, refunded_cents), amount_cents),
             status = new_status, last_event_id = _event_id, updated_at = now()
       WHERE id = p.id;
      res := 'applied';
    ELSE
      res := 'stale';
    END IF;
  END IF;

  INSERT INTO public.stripe_events (event_id, type, payment_id, result)
  VALUES (_event_id, left(coalesce(_type, ''), 100), p.id, res);
  RETURN res;
END;
$function$;
REVOKE ALL ON FUNCTION public.stripe_apply_event(text, text, text, text, text, bigint, text, bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.stripe_apply_event(text, text, text, text, text, bigint, text, bigint) TO service_role;
