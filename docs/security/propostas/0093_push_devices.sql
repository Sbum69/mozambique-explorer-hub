-- =====================================================================
-- Rovuma GO — 0093 — Dispositivos para notificações push da app (iOS/Android)
-- PROPOSTA — não aplicada. Validada em ROLLBACK (docs/security/testes/0093_push_devices.sql).
-- Número 0093: 0090 está reservado (feat/prova-negocio-creditos), 0091–0092 no rebrand.
--
-- A app guarda aqui o token do telemóvel (APNs no iOS, FCM no Android) depois de a pessoa
-- aceitar as notificações. Escrita só pelas funções register_push_device / unregister_push_device;
-- cada pessoa lê os seus dispositivos; o envio é feito no servidor (service role).
-- O visitante (anon) não tem nenhum grant. Apagar a conta apaga os dispositivos: ON DELETE CASCADE
-- quando a conta é apagada, e um trigger quando a conta é anonimizada (profiles.deleted_at).
-- Máximo de 10 dispositivos por pessoa (os mais antigos saem).
-- =====================================================================

CREATE TABLE public.push_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  platform text NOT NULL CHECK (platform IN ('ios', 'android')),
  token text NOT NULL UNIQUE CHECK (char_length(token) BETWEEN 20 AND 4096),
  lang text NOT NULL DEFAULT 'pt' CHECK (lang IN ('pt', 'en')),
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX push_devices_user_idx ON public.push_devices (user_id, last_seen_at DESC);

ALTER TABLE public.push_devices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_devices FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.push_devices TO authenticated;

CREATE POLICY "Users read their own devices" ON public.push_devices
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.register_push_device(_platform text, _token text, _lang text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE uid uuid := auth.uid(); tok text := btrim(coalesce(_token, '')); new_id uuid;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'NOT_AUTHENTICATED'; END IF;
  IF _platform IS NULL OR _platform NOT IN ('ios', 'android') THEN RAISE EXCEPTION 'PUSH_INVALID_PLATFORM'; END IF;
  IF char_length(tok) < 20 OR char_length(tok) > 4096 THEN RAISE EXCEPTION 'PUSH_INVALID_TOKEN'; END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = uid AND deleted_at IS NOT NULL) THEN
    RAISE EXCEPTION 'ACCOUNT_DELETED';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('push:' || uid::text));
  -- The same phone signed in with another account: the token moves to the account now in use.
  INSERT INTO public.push_devices (user_id, platform, token, lang, last_seen_at)
  VALUES (uid, _platform, tok, CASE WHEN _lang = 'en' THEN 'en' ELSE 'pt' END, clock_timestamp())
  ON CONFLICT (token) DO UPDATE
     SET user_id = EXCLUDED.user_id, platform = EXCLUDED.platform, lang = EXCLUDED.lang,
         last_seen_at = clock_timestamp()
  RETURNING id INTO new_id;
  DELETE FROM public.push_devices
   WHERE user_id = uid
     AND id NOT IN (SELECT id FROM public.push_devices WHERE user_id = uid
                     ORDER BY last_seen_at DESC LIMIT 10);
  RETURN new_id;
END;
$function$;
REVOKE ALL ON FUNCTION public.register_push_device(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_push_device(text, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.unregister_push_device(_token text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE uid uuid := auth.uid(); n int;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'NOT_AUTHENTICATED'; END IF;
  DELETE FROM public.push_devices WHERE user_id = uid AND token = btrim(coalesce(_token, ''));
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n > 0;
END;
$function$;
REVOKE ALL ON FUNCTION public.unregister_push_device(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.unregister_push_device(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.push_devices_on_profile_deleted()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  DELETE FROM public.push_devices WHERE user_id = NEW.id;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.push_devices_on_profile_deleted() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER push_devices_profile_deleted
  AFTER UPDATE OF deleted_at ON public.profiles
  FOR EACH ROW WHEN (NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL)
  EXECUTE FUNCTION public.push_devices_on_profile_deleted();
