-- 0087: reward photos + single-use voucher/discount code pool
-- 1) rewards.image_url + public bucket "reward-images" (path: <business_id>/<file>)
-- 2) reward_codes: codes the business uploads; one is handed out per redemption
-- 3) redeem_reward hands out one pool code (atomic); validate_voucher accepts the
--    EK code OR the pool code, marks it used once, and refuses expired rewards.

ALTER TABLE public.rewards ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE public.rewards DROP CONSTRAINT IF EXISTS rewards_image_url_len;
ALTER TABLE public.rewards ADD CONSTRAINT rewards_image_url_len
  CHECK (image_url IS NULL OR length(image_url) <= 500);

ALTER TABLE public.reward_redemptions ADD COLUMN IF NOT EXISTS delivered_code text;

CREATE TABLE IF NOT EXISTS public.reward_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reward_id uuid NOT NULL REFERENCES public.rewards(id) ON DELETE CASCADE,
  code text NOT NULL CHECK (code = upper(btrim(code)) AND length(code) BETWEEN 3 AND 64),
  redemption_id uuid UNIQUE REFERENCES public.reward_redemptions(id) ON DELETE SET NULL,
  assigned_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (reward_id, code)
);
CREATE INDEX IF NOT EXISTS reward_codes_free_idx ON public.reward_codes (reward_id, created_at) WHERE redemption_id IS NULL;

ALTER TABLE public.reward_codes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.reward_codes FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.reward_codes TO authenticated;

DROP POLICY IF EXISTS "Owners view own reward codes" ON public.reward_codes;
CREATE POLICY "Owners view own reward codes" ON public.reward_codes FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role) OR EXISTS (
  SELECT 1 FROM public.rewards r WHERE r.id = reward_id AND r.business_id IS NOT NULL AND public.owns_business(r.business_id)));

DROP POLICY IF EXISTS "Owners add reward codes" ON public.reward_codes;
CREATE POLICY "Owners add reward codes" ON public.reward_codes FOR INSERT TO authenticated
WITH CHECK (redemption_id IS NULL AND assigned_at IS NULL AND EXISTS (
  SELECT 1 FROM public.rewards r WHERE r.id = reward_id AND r.business_id IS NOT NULL
    AND public.owns_business(r.business_id) AND public.commercial_activity_public(r.business_id)));

DROP POLICY IF EXISTS "Owners delete unassigned reward codes" ON public.reward_codes;
CREATE POLICY "Owners delete unassigned reward codes" ON public.reward_codes FOR DELETE TO authenticated
USING (redemption_id IS NULL AND EXISTS (
  SELECT 1 FROM public.rewards r WHERE r.id = reward_id AND r.business_id IS NOT NULL AND public.owns_business(r.business_id)));

CREATE OR REPLACE FUNCTION public.reward_codes_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  NEW.code := upper(btrim(NEW.code));
  IF (SELECT count(*) FROM public.reward_codes WHERE reward_id = NEW.reward_id) >= 1000 THEN
    RAISE EXCEPTION 'TOO_MANY_CODES';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS reward_codes_guard ON public.reward_codes;
CREATE TRIGGER reward_codes_guard BEFORE INSERT ON public.reward_codes
FOR EACH ROW EXECUTE FUNCTION public.reward_codes_guard();

-- Storage: public bucket for reward photos, only the business owner writes.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('reward-images', 'reward-images', true, 3145728, ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "reward_images_owner_insert" ON storage.objects;
CREATE POLICY "reward_images_owner_insert" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'reward-images' AND (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
  AND (public.has_role(auth.uid(), 'admin'::public.app_role) OR public.owns_business(((storage.foldername(name))[1])::uuid)));
DROP POLICY IF EXISTS "reward_images_owner_update" ON storage.objects;
CREATE POLICY "reward_images_owner_update" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'reward-images' AND (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
  AND (public.has_role(auth.uid(), 'admin'::public.app_role) OR public.owns_business(((storage.foldername(name))[1])::uuid)));
DROP POLICY IF EXISTS "reward_images_owner_delete" ON storage.objects;
CREATE POLICY "reward_images_owner_delete" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'reward-images' AND (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
  AND (public.has_role(auth.uid(), 'admin'::public.app_role) OR public.owns_business(((storage.foldername(name))[1])::uuid)));

CREATE OR REPLACE FUNCTION public.redeem_reward(_reward_id uuid, _request_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE uid uuid := auth.uid(); r public.rewards; bal integer; red public.reward_redemptions; pc public.reward_codes; has_pool boolean;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('redeem:' || uid::text));
  SELECT * INTO red FROM public.reward_redemptions WHERE user_id=uid AND request_id=_request_id;
  IF FOUND THEN RETURN jsonb_build_object('redemption_id',red.id,'code',red.code,'delivered_code',red.delivered_code,'duplicate',true); END IF;
  SELECT * INTO r FROM public.rewards WHERE id=_reward_id FOR UPDATE;
  IF NOT FOUND OR NOT r.active THEN RAISE EXCEPTION 'reward_unavailable'; END IF;
  IF r.business_id IS NOT NULL AND NOT public.commercial_activity_public(r.business_id) THEN RAISE EXCEPTION 'reward_unavailable'; END IF;
  IF r.valid_until IS NOT NULL AND r.valid_until < (now() AT TIME ZONE 'Africa/Maputo')::date THEN RAISE EXCEPTION 'reward_expired'; END IF;
  IF r.business_id IS NOT NULL AND public.owns_business(r.business_id) THEN RAISE EXCEPTION 'own_reward'; END IF;
  IF r.stock IS NOT NULL AND r.stock <= 0 THEN RAISE EXCEPTION 'out_of_stock'; END IF;
  SELECT EXISTS (SELECT 1 FROM public.reward_codes WHERE reward_id = r.id) INTO has_pool;
  IF has_pool THEN
    SELECT * INTO pc FROM public.reward_codes WHERE reward_id = r.id AND redemption_id IS NULL
      ORDER BY created_at, id LIMIT 1 FOR UPDATE SKIP LOCKED;
    IF NOT FOUND THEN RAISE EXCEPTION 'out_of_stock'; END IF;
  END IF;
  SELECT COALESCE(sum(points),0) INTO bal FROM public.points_ledger WHERE user_id=uid;
  IF bal < r.cost_points THEN RAISE EXCEPTION 'insufficient_balance'; END IF;
  INSERT INTO public.reward_redemptions(user_id,reward_id,cost_points,code,request_id,delivered_code)
  VALUES (uid,r.id,r.cost_points,'EK-' || upper(substr(md5(gen_random_uuid()::text),1,10)),_request_id,
          CASE WHEN has_pool THEN pc.code END) RETURNING * INTO red;
  IF has_pool THEN UPDATE public.reward_codes SET redemption_id = red.id, assigned_at = now() WHERE id = pc.id; END IF;
  INSERT INTO public.points_ledger(user_id,points,kind,reason,source_type,source_id)
  VALUES (uid,-r.cost_points,'redemption','reward_redeemed','reward_redemption',red.id);
  IF r.stock IS NOT NULL THEN UPDATE public.rewards SET stock = stock - 1 WHERE id=r.id; END IF;
  RETURN jsonb_build_object('redemption_id',red.id,'code',red.code,'delivered_code',red.delivered_code,'duplicate',false);
END $function$;

CREATE OR REPLACE FUNCTION public.validate_voucher(_code text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE uid uuid := auth.uid(); c text := upper(btrim(_code)); red public.reward_redemptions; r public.rewards; is_admin boolean;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  is_admin := public.has_role(uid, 'admin'::public.app_role);
  SELECT * INTO red FROM public.reward_redemptions WHERE code = c FOR UPDATE;
  IF NOT FOUND THEN
    -- business code from the pool (unused redemptions first)
    SELECT rr.* INTO red FROM public.reward_codes rc
      JOIN public.reward_redemptions rr ON rr.id = rc.redemption_id
      JOIN public.rewards w ON w.id = rc.reward_id
     WHERE rc.code = c AND (is_admin OR (w.business_id IS NOT NULL AND public.owns_business(w.business_id)))
     ORDER BY (rr.used_at IS NOT NULL), rr.created_at LIMIT 1
     FOR UPDATE OF rr;
    IF NOT FOUND THEN RAISE EXCEPTION 'voucher_not_found'; END IF;
  END IF;
  SELECT * INTO r FROM public.rewards WHERE id = red.reward_id;
  IF NOT (is_admin OR (r.business_id IS NOT NULL AND public.owns_business(r.business_id))) THEN
    RAISE EXCEPTION 'voucher_not_found';
  END IF;
  IF red.used_at IS NOT NULL THEN
    RETURN jsonb_build_object('status','already_used','used_at',red.used_at,'redeemed_at',red.created_at,
      'title_pt',r.title_pt,'title_en',COALESCE(r.title_en,r.title_pt),'cost_points',red.cost_points);
  END IF;
  IF r.valid_until IS NOT NULL AND r.valid_until < (now() AT TIME ZONE 'Africa/Maputo')::date THEN
    RETURN jsonb_build_object('status','expired','valid_until',r.valid_until,'redeemed_at',red.created_at,
      'title_pt',r.title_pt,'title_en',COALESCE(r.title_en,r.title_pt),'cost_points',red.cost_points);
  END IF;
  UPDATE public.reward_redemptions SET used_at = now(), used_by = uid WHERE id = red.id;
  RETURN jsonb_build_object('status','validated','used_at',now(),'redeemed_at',red.created_at,
    'title_pt',r.title_pt,'title_en',COALESCE(r.title_en,r.title_pt),'cost_points',red.cost_points);
END $function$;
