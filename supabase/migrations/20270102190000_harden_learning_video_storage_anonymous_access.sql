-- Keep anonymous visitors out of private learning-video storage.
-- Authenticated content admins retain the existing user-folder boundary.
REVOKE ALL PRIVILEGES ON TABLE storage.objects FROM anon;

DROP POLICY IF EXISTS "content admins delete learning videos" ON storage.objects;
CREATE POLICY "content admins delete learning videos"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'abacus-learning-videos'
    AND abacus.is_content_admin()
    AND COALESCE((auth.jwt()->>'is_anonymous')::boolean, false) = false
    AND (storage.foldername(name))[1] = 'learning-videos'
    AND (storage.foldername(name))[2] = auth.uid()::text
  );

DROP POLICY IF EXISTS "content admins upload learning videos" ON storage.objects;
CREATE POLICY "content admins upload learning videos"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'abacus-learning-videos'
    AND abacus.is_content_admin()
    AND COALESCE((auth.jwt()->>'is_anonymous')::boolean, false) = false
    AND (storage.foldername(name))[1] = 'learning-videos'
    AND (storage.foldername(name))[2] = auth.uid()::text
  );
