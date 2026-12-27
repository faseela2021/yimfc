-- Lets members send in their own Thulli contributions. Apply once, as a database migration.
-- A member's own entry waits as 'pending' until an admin confirms the money has arrived.
-- Records already there, and those admins add, are 'confirmed'.
ALTER TABLE public.thulli_contributions
  ADD COLUMN status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('pending', 'confirmed'));

-- Approved members can add a pending entry in their own name, and nothing else. Reading is unchanged:
-- admins see everyone's contributions, and members see only their own.
CREATE POLICY thulli_member_insert ON public.thulli_contributions FOR INSERT TO authenticated
  WITH CHECK (
    status = 'pending'
    AND char_length(notes) <= 200
    AND member_id = (SELECT id FROM public.members WHERE user_id = (SELECT auth.uid()) AND status = 'approved')
  );
