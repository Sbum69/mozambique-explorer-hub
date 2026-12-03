-- =====================================================================
-- EKAYA — 0089 — Feedback sobre a plataforma (estrelas 0–5 + justificação)
-- 2026-12-03
--
-- Só utilizadores com conta. Cada pessoa escreve pela função
-- submit_platform_feedback (máx. 3 por 24 h); não há escrita direta na tabela.
-- Leitura: cada pessoa vê o seu feedback; o administrador (2FA, has_role) vê tudo.
-- O visitante (anon) não tem nenhum grant. Apagar a conta apaga o feedback
-- (ON DELETE CASCADE).
-- =====================================================================

CREATE TABLE public.platform_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  rating smallint NOT NULL CHECK (rating BETWEEN 0 AND 5),
  comment text NOT NULL CHECK (char_length(btrim(comment)) BETWEEN 3 AND 1000),
  page text CHECK (page IS NULL OR char_length(page) <= 200),
  lang text NOT NULL CHECK (lang IN ('pt', 'en')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX platform_feedback_created_idx ON public.platform_feedback (created_at DESC);
CREATE INDEX platform_feedback_user_idx ON public.platform_feedback (user_id, created_at DESC);

ALTER TABLE public.platform_feedback ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.platform_feedback FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.platform_feedback TO authenticated;

CREATE POLICY "Users read their own feedback" ON public.platform_feedback
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Admins read all feedback" ON public.platform_feedback
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE OR REPLACE FUNCTION public.submit_platform_feedback(_rating int, _comment text, _page text, _lang text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE uid uuid := auth.uid(); c text := btrim(coalesce(_comment, '')); new_id uuid;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'NOT_AUTHENTICATED'; END IF;
  IF _rating IS NULL OR _rating < 0 OR _rating > 5 THEN RAISE EXCEPTION 'FEEDBACK_INVALID_RATING'; END IF;
  IF char_length(c) < 3 THEN RAISE EXCEPTION 'FEEDBACK_COMMENT_REQUIRED'; END IF;
  IF char_length(c) > 1000 THEN RAISE EXCEPTION 'FEEDBACK_COMMENT_TOO_LONG'; END IF;
  -- Serialises parallel requests of the same person so the limit holds.
  PERFORM pg_advisory_xact_lock(hashtext('feedback:' || uid::text));
  IF (SELECT count(*) FROM public.platform_feedback
       WHERE user_id = uid AND created_at > now() - interval '24 hours') >= 3 THEN
    RAISE EXCEPTION 'FEEDBACK_LIMIT';
  END IF;
  INSERT INTO public.platform_feedback (user_id, rating, comment, page, lang)
  VALUES (uid, _rating, c, nullif(left(btrim(coalesce(_page, '')), 200), ''),
          CASE WHEN _lang = 'en' THEN 'en' ELSE 'pt' END)
  RETURNING id INTO new_id;
  RETURN new_id;
END;
$function$;
REVOKE ALL ON FUNCTION public.submit_platform_feedback(int, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_platform_feedback(int, text, text, text) TO authenticated;
