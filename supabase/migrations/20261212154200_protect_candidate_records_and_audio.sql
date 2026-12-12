BEGIN;

-- Stop the legacy public tracker and keep application data in server-checked routes.
DO $$
BEGIN
  IF to_regprocedure('public.track_candidate_status(text)') IS NOT NULL THEN
    REVOKE EXECUTE ON FUNCTION public.track_candidate_status(text) FROM PUBLIC, anon, authenticated;
  END IF;
END $$;

ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
REVOKE SELECT, INSERT, UPDATE, DELETE ON public.applications FROM PUBLIC, anon;
DROP POLICY IF EXISTS "apps_read_public" ON public.applications;
DROP POLICY IF EXISTS "apps_update_all" ON public.applications;
DROP POLICY IF EXISTS "apps_delete_all" ON public.applications;
DROP POLICY IF EXISTS "apps_insert_public" ON public.applications;
DROP POLICY IF EXISTS "anyone can apply" ON public.applications;
DROP POLICY IF EXISTS "anyone can apply to active offers" ON public.applications;
DROP POLICY IF EXISTS "apps_read_admin" ON public.applications;
DROP POLICY IF EXISTS "apps_update_admin" ON public.applications;
DROP POLICY IF EXISTS "apps_delete_admin" ON public.applications;
DROP POLICY IF EXISTS "quickhire_admin_application_access" ON public.applications;
CREATE POLICY "quickhire_admin_application_access" ON public.applications FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR ((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR ((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "quickhire_require_application_admin" ON public.applications;
CREATE POLICY "quickhire_require_application_admin" ON public.applications AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR ((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR ((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

ALTER TABLE public.applications ADD COLUMN IF NOT EXISTS dossier_access_code text;
ALTER TABLE public.applications ALTER COLUMN dossier_access_code
  SET DEFAULT ('QH-' || upper(replace(gen_random_uuid()::text, '-', '')));
UPDATE public.applications SET dossier_access_code = DEFAULT WHERE dossier_access_code IS NULL;
ALTER TABLE public.applications ALTER COLUMN dossier_access_code SET NOT NULL;

ALTER TABLE public.applications ADD COLUMN IF NOT EXISTS gate_pass_code text;
ALTER TABLE public.applications ALTER COLUMN gate_pass_code
  SET DEFAULT ('QH-' || upper(left(replace(gen_random_uuid()::text, '-', ''), 12)));
UPDATE public.applications SET gate_pass_code = DEFAULT WHERE coalesce(trim(gate_pass_code), '') = '';

UPDATE storage.buckets SET public = false WHERE id = 'voice-notes';
DROP POLICY IF EXISTS "anon upload voice" ON storage.objects;
DROP POLICY IF EXISTS "quickhire_private_voice_reads" ON storage.objects;
CREATE POLICY "quickhire_private_voice_reads" ON storage.objects AS RESTRICTIVE FOR SELECT TO anon, authenticated
  USING (bucket_id <> 'voice-notes' OR public.has_role(auth.uid(), 'admin') OR ((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');
DROP POLICY IF EXISTS "admin read voice" ON storage.objects;
CREATE POLICY "admin read voice" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'voice-notes' AND (public.has_role(auth.uid(), 'admin') OR ((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'));

COMMIT;
