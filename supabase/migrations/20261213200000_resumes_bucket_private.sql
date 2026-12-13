-- Candidate CVs are not public documents. Reads go through signed URLs minted
-- server-side (/api/employer, /api/wave, and the admin applicant page), so the
-- bucket no longer needs to be publicly readable. Uploads keep working through
-- /api/upload, which uses the service role.
UPDATE storage.buckets SET public = false WHERE id = 'resumes';

DROP POLICY IF EXISTS "anon upload cvs" ON storage.objects;
CREATE POLICY "anon upload cvs" ON storage.objects FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'resumes');
