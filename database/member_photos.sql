-- Stores one small profile photo for each member. Apply once, as a database migration.
-- The website shrinks a photo to a 256 pixel square JPEG before saving it, so each row is a few
-- dozen kilobytes at most. Deleting a member deletes their photo.
CREATE TABLE public.member_photos (
  member_id uuid PRIMARY KEY REFERENCES public.members(id) ON DELETE CASCADE,
  photo text NOT NULL CHECK (
    char_length(photo) <= 100000
    AND photo ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$'
  )
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.member_photos TO authenticated;
GRANT ALL ON public.member_photos TO service_role;
ALTER TABLE public.member_photos ENABLE ROW LEVEL SECURITY;

-- Members see and manage only their own photo, and admins everyone's, like the rest of a member's
-- record. A rejected member can still remove their photo, but not add or change one.
CREATE POLICY member_photos_read ON public.member_photos FOR SELECT TO authenticated
  USING (
    member_id = (SELECT public.my_member_id())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
  );
CREATE POLICY member_photos_insert ON public.member_photos FOR INSERT TO authenticated
  WITH CHECK (
    member_id = (SELECT id FROM public.members WHERE user_id = (SELECT auth.uid()) AND status <> 'rejected')
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
  );
CREATE POLICY member_photos_update ON public.member_photos FOR UPDATE TO authenticated
  USING (
    member_id = (SELECT public.my_member_id())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
  )
  WITH CHECK (
    member_id = (SELECT id FROM public.members WHERE user_id = (SELECT auth.uid()) AND status <> 'rejected')
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
  );
CREATE POLICY member_photos_delete ON public.member_photos FOR DELETE TO authenticated
  USING (
    member_id = (SELECT public.my_member_id())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
  );
