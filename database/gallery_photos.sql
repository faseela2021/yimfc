-- Stores the club's gallery: the latest 7 photos. Apply once, as a database migration.
-- The website shrinks each photo to a JPEG before saving it, with a small copy for the thumbnails.
CREATE TABLE public.gallery_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  added_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  photo text NOT NULL CHECK (
    char_length(photo) <= 600000
    AND photo ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$'
  ),
  thumbnail text NOT NULL CHECK (
    char_length(thumbnail) <= 80000
    AND thumbnail ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$'
  )
);
-- Admins send only the pictures: the database sets the time a photo was added.
REVOKE ALL ON public.gallery_photos FROM anon, authenticated;
GRANT SELECT ON public.gallery_photos TO anon, authenticated;
GRANT INSERT (photo, thumbnail), DELETE ON public.gallery_photos TO authenticated;
GRANT ALL ON public.gallery_photos TO service_role;
ALTER TABLE public.gallery_photos ENABLE ROW LEVEL SECURITY;

-- Club home is open to visitors, so everyone can see the gallery. Only admins change it.
CREATE POLICY gallery_photos_read ON public.gallery_photos FOR SELECT TO anon, authenticated
  USING (true);
CREATE POLICY gallery_photos_insert ON public.gallery_photos FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY gallery_photos_delete ON public.gallery_photos FOR DELETE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

-- Adding an eighth photo deletes the oldest. The lock makes admins who add photos at the same
-- moment take turns, so the gallery can't end up with more than 7.
CREATE FUNCTION public.keep_latest_gallery_photos() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('gallery_photos'));
  DELETE FROM public.gallery_photos WHERE id IN (
    SELECT id FROM public.gallery_photos ORDER BY added_at DESC, id DESC OFFSET 7
  );
  RETURN NULL;
END $$;
CREATE TRIGGER gallery_photos_keep_latest AFTER INSERT ON public.gallery_photos
  FOR EACH STATEMENT EXECUTE FUNCTION public.keep_latest_gallery_photos();
