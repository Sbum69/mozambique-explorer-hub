-- =====================================================================
-- Rovuma GO — 0091 — Rebranding: textos visíveis gravados na BD
-- Aprovada e aplicada em produção a 2026-12-17 (validada antes em ROLLBACK).
--
-- PORQUÊ
--   O nome da app passa de EKAYA a Rovuma GO (docs/REBRAND.md). Quatro sítios da BD escrevem o nome
--   antigo em texto que o utilizador lê:
--     * public.assistant_faq_entries: 18 entradas (respostas e perguntas, PT e EN) com "EKAYA";
--     * notificações de três funções: admin_assign_business_owner ("na Ekaya"),
--       businesses_notify_decision ("equipa Ekaya") e claim_business_invite ("no EKAYA").
--   As funções são copiadas da definição em produção (pg_get_functiondef, 17/12/2026) e só muda o
--   nome no texto das notificações. Nada mais muda: assinatura, SECURITY DEFINER, search_path,
--   validações, grants (CREATE OR REPLACE mantém-nos) e triggers.
--
-- O QUE NÃO MUDA (de propósito)
--   * Notificações já enviadas (histórico do utilizador).
--   * profiles.display_name de contas de teste ("EKAYA Teste …") e o negócio de teste: são dados.
--   * Chaves internas ekaya.* (set_config) e sementes de hash 'ekaya-quota'/'ekaya-leads': não se
--     veem e mudá-las reiniciaria quotas.
--   * Tabelas, funções, buckets e o projeto Lovable mantêm os nomes.
--
-- FAQ: como faz admin_save_faq_entry, a versão atual de cada entrada alterada vai primeiro para
--   assistant_faq_versions (append-only) e version sobe 1.
--
-- ORDEM: independente da versão legal (0092). Aplicada depois do merge do PR do rebranding (#94).
-- REVERTER: as respostas antigas ficam em assistant_faq_versions (reason '0091: rebranding');
--   as funções voltam com as definições de 0039/0051/0022 (ou de produção antes desta proposta).
-- Teste: docs/security/testes/0091_rebrand_db_texts.sql
-- =====================================================================

-- 1) FAQ do assistente: guardar a versão atual e trocar o nome.
INSERT INTO public.assistant_faq_versions (entry_id, version, snapshot, reason, created_by)
SELECT e.id, e.version, to_jsonb(e), '0091: rebranding EKAYA -> Rovuma GO', NULL
  FROM public.assistant_faq_entries e
 WHERE concat_ws(' ', e.question_pt, e.question_en, e.answer_pt, e.answer_en) ~* 'ekaya';

UPDATE public.assistant_faq_entries SET
  question_pt = regexp_replace(question_pt, 'EKAYA|Ekaya', 'Rovuma GO', 'g'),
  question_en = regexp_replace(question_en, 'EKAYA|Ekaya', 'Rovuma GO', 'g'),
  answer_pt   = regexp_replace(answer_pt,   'EKAYA|Ekaya', 'Rovuma GO', 'g'),
  answer_en   = regexp_replace(answer_en,   'EKAYA|Ekaya', 'Rovuma GO', 'g'),
  version = version + 1,
  updated_at = now()
WHERE concat_ws(' ', question_pt, question_en, answer_pt, answer_en) ~* 'ekaya';

-- 2) Notificações: só o nome no texto.
CREATE OR REPLACE FUNCTION public.admin_assign_business_owner(_business_id uuid, _email text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
DECLARE b public.businesses; target uuid; confirmed timestamptz; owner_role app_role;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
  SELECT * INTO b FROM public.businesses WHERE id = _business_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;
  IF b.owner_id IS NOT NULL THEN RAISE EXCEPTION 'ALREADY_OWNED'; END IF;
  SELECT u.id, u.email_confirmed_at INTO target, confirmed FROM auth.users u
   WHERE lower(u.email) = lower(btrim(_email)) LIMIT 1;
  IF target IS NULL OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = target) THEN RAISE EXCEPTION 'USER_NOT_FOUND'; END IF;
  IF confirmed IS NULL THEN RAISE EXCEPTION 'USER_NOT_CONFIRMED'; END IF;
  IF public.has_role(target, 'admin') THEN RAISE EXCEPTION 'USER_IS_ADMIN'; END IF;
  IF EXISTS (SELECT 1 FROM public.businesses WHERE owner_id = target) THEN RAISE EXCEPTION 'USER_HAS_BUSINESS'; END IF;
  UPDATE public.businesses SET owner_id = target, updated_at = now() WHERE id = b.id;
  owner_role := CASE WHEN b.type = 'large' THEN 'business_large'::app_role ELSE 'business_small'::app_role END;
  INSERT INTO public.user_roles (user_id, role) VALUES (target, owner_role) ON CONFLICT (user_id, role) DO NOTHING;
  DELETE FROM public.user_roles WHERE user_id = target AND role = 'tourist';
  INSERT INTO public.notifications (user_id, type, title_pt, title_en, body_pt, body_en, link)
  VALUES (target, 'business', 'Negócio atribuído', 'Business assigned',
    'Passaste a gerir o negócio "' || b.name || '" no Rovuma GO. Revê o perfil, as atividades e os horários no teu painel.',
    'You now manage the business "' || b.name || '" on Rovuma GO. Review its profile, activities and schedules in your dashboard.',
    '/business-dashboard');
  RETURN jsonb_build_object('business_id', b.id, 'owner_id', target, 'role', owner_role);
END $function$;

CREATE OR REPLACE FUNCTION public.businesses_notify_decision()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('approved','rejected','suspended') AND NEW.owner_id IS NOT NULL THEN
    IF NEW.status = 'approved' AND OLD.status = 'suspended' THEN
      INSERT INTO public.notifications (user_id, type, title_pt, title_en, body_pt, body_en, link)
      VALUES (NEW.owner_id, 'business', 'Negócio reativado', 'Business reactivated',
        'O teu negócio "' || NEW.name || '" foi reativado e voltou a estar visível em Negócios Locais.',
        'Your business "' || NEW.name || '" was reactivated and is listed in Local Businesses again.',
        '/business-dashboard');
    ELSIF NEW.status = 'approved' THEN
      INSERT INTO public.notifications (user_id, type, title_pt, title_en, body_pt, body_en, link)
      VALUES (NEW.owner_id, 'business', 'Negócio aprovado', 'Business approved',
        'O teu negócio "' || NEW.name || '" foi aprovado e já está visível em Negócios Locais.',
        'Your business "' || NEW.name || '" was approved and is now listed in Local Businesses.',
        '/business-dashboard');
    ELSIF NEW.status = 'suspended' THEN
      INSERT INTO public.notifications (user_id, type, title_pt, title_en, body_pt, body_en, link)
      VALUES (NEW.owner_id, 'business', 'Negócio suspenso', 'Business suspended',
        'O teu negócio "' || NEW.name || '" foi suspenso e deixou de estar visível e reservável.' || COALESCE(' Motivo: ' || NULLIF(NEW.rejection_reason,''), '') || ' As reservas já existentes mantêm-se; contacta a equipa Rovuma GO.',
        'Your business "' || NEW.name || '" was suspended and is no longer listed or bookable.' || COALESCE(' Reason: ' || NULLIF(NEW.rejection_reason,''), '') || ' Existing bookings remain; please contact the Rovuma GO team.',
        '/business-dashboard');
    ELSE
      INSERT INTO public.notifications (user_id, type, title_pt, title_en, body_pt, body_en, link)
      VALUES (NEW.owner_id, 'business', 'Negócio rejeitado', 'Business rejected',
        'O teu negócio "' || NEW.name || '" foi rejeitado.' || COALESCE(' Motivo: ' || NULLIF(NEW.rejection_reason,''), '') || ' Corrige os dados ou contacta a equipa Rovuma GO.',
        'Your business "' || NEW.name || '" was rejected.' || COALESCE(' Reason: ' || NULLIF(NEW.rejection_reason,''), '') || ' Please fix the details or contact the Rovuma GO team.',
        '/business-dashboard');
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.claim_business_invite(_token text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE inv public.business_invites; b public.businesses; me uuid := auth.uid(); owner_role app_role; saved_claims text;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'NOT_AUTHENTICATED'; END IF;
  SELECT * INTO inv FROM public.business_invites
   WHERE token_hash = encode(digest(coalesce(_token, ''), 'sha256'), 'hex') FOR UPDATE;
  IF inv.id IS NULL OR inv.used_at IS NOT NULL OR inv.revoked_at IS NOT NULL OR inv.expires_at < now() THEN
    RAISE EXCEPTION 'INVITE_INVALID';
  END IF;
  IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = me AND role = 'admin') THEN
    RAISE EXCEPTION 'USER_IS_ADMIN';
  END IF;
  IF EXISTS (SELECT 1 FROM public.businesses WHERE owner_id = me) THEN RAISE EXCEPTION 'USER_HAS_BUSINESS'; END IF;
  SELECT * INTO b FROM public.businesses WHERE id = inv.business_id FOR UPDATE;
  IF b.owner_id IS NOT NULL THEN RAISE EXCEPTION 'ALREADY_OWNED'; END IF;
  saved_claims := current_setting('request.jwt.claims', true);
  PERFORM set_config('request.jwt.claims', '', true);
  UPDATE public.businesses SET owner_id = me, updated_at = now() WHERE id = b.id;
  PERFORM set_config('request.jwt.claims', coalesce(saved_claims, ''), true);
  UPDATE public.business_invites SET used_at = now(), used_by = me WHERE id = inv.id;
  owner_role := CASE WHEN b.type = 'large' THEN 'business_large'::app_role ELSE 'business_small'::app_role END;
  INSERT INTO public.user_roles (user_id, role) VALUES (me, owner_role) ON CONFLICT (user_id, role) DO NOTHING;
  DELETE FROM public.user_roles WHERE user_id = me AND role = 'tourist';
  INSERT INTO public.notifications (user_id, type, title_pt, title_en, body_pt, body_en, link)
  VALUES (me, 'business', 'Negócio atribuído', 'Business assigned',
    'Passaste a gerir o negócio "' || b.name || '" no Rovuma GO. Revê o perfil, as atividades e os horários no teu painel.',
    'You now manage the business "' || b.name || '" on Rovuma GO. Review its profile, activities and schedules in your dashboard.',
    '/business-dashboard');
  RETURN b.id;
END;
$function$;
