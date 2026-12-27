-- Club fees and Thulli. Apply once, as a database migration.
-- Existing members, charges and payments are kept.

-- 1. The monthly, Friday match and tournament fees are set in Club settings.
ALTER TABLE public.club_settings DROP CONSTRAINT IF EXISTS club_settings_monthly_fee_check;
ALTER TABLE public.club_settings
  ADD CONSTRAINT club_settings_monthly_fee_check CHECK (monthly_fee >= 0),
  ADD COLUMN friday_match_fee numeric(10,2) NOT NULL DEFAULT 5 CHECK (friday_match_fee >= 0),
  ADD COLUMN tournament_fee numeric(10,2) NOT NULL DEFAULT 5 CHECK (tournament_fee >= 0);

-- The job on the 1st charges the fee from Club settings instead of a fixed SAR 5, and nothing when it is 0.
CREATE OR REPLACE FUNCTION public.generate_monthly_charges(_month date DEFAULT (now() AT TIME ZONE 'Asia/Riyadh')::date) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE n integer; first_day date:=date_trunc('month',_month)::date; BEGIN
 INSERT INTO public.charges(member_id,fee_type,amount,due_date,description,charge_key) SELECT m.id,'Monthly Fee',s.monthly_fee,first_day,to_char(first_day,'FMMonth YYYY')||' membership','monthly:'||to_char(first_day,'YYYY-MM') FROM public.members m CROSS JOIN public.club_settings s WHERE m.status<>'rejected' AND m.joined_at<=first_day AND s.monthly_fee>0 ON CONFLICT(member_id,charge_key) DO NOTHING; GET DIAGNOSTICS n=ROW_COUNT; RETURN n; END $$;

-- 2. There is no registration fee, so an approved member can play straight away.
-- The old registration_fee and registration_paid columns stay, unused, so no history is lost.
CREATE OR REPLACE FUNCTION public.check_attendance_eligibility() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN IF NOT EXISTS(SELECT 1 FROM public.members WHERE id=NEW.member_id AND status='approved') THEN RAISE EXCEPTION 'Member must be approved before playing.'; END IF; IF EXISTS(SELECT 1 FROM public.sessions WHERE id=NEW.session_id AND status='cancelled') THEN RAISE EXCEPTION 'Attendance cannot be recorded for a cancelled session.'; END IF; RETURN NEW; END $$;
CREATE OR REPLACE FUNCTION public.manage_match_player() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE f record; BEGIN
 SELECT * INTO f FROM public.fixtures WHERE id=NEW.fixture_id FOR UPDATE;
 IF TG_OP='UPDATE' AND (NEW.member_id<>OLD.member_id OR NEW.fixture_id<>OLD.fixture_id) THEN RAISE EXCEPTION 'Player and fixture cannot be changed.'; END IF;
 IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(),'admin') THEN
 IF NEW.member_id IS DISTINCT FROM public.my_member_id() THEN RAISE EXCEPTION 'You can only update your own availability.'; END IF;
 IF TG_OP='INSERT' THEN IF NEW.confirmed OR NEW.no_show THEN RAISE EXCEPTION 'Only admins confirm players or no-shows.'; END IF;
 ELSE IF NEW.confirmed<>OLD.confirmed OR NEW.no_show<>OLD.no_show THEN RAISE EXCEPTION 'Only admins confirm players or no-shows.'; END IF; END IF; END IF;
 IF f.status='cancelled' THEN RAISE EXCEPTION 'This fixture is cancelled.'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.members WHERE id=NEW.member_id AND status='approved') THEN RAISE EXCEPTION 'Member must be approved before playing.'; END IF;
 IF NEW.confirmed THEN IF NOT NEW.available THEN RAISE EXCEPTION 'Confirmed players must be available.'; END IF;
 IF (SELECT count(*) FROM public.match_players WHERE fixture_id=NEW.fixture_id AND confirmed AND member_id<>NEW.member_id)>=f.squad_cap THEN RAISE EXCEPTION 'Squad limit reached. Remove a confirmed player first.'; END IF; END IF;
 IF NEW.no_show AND NOT NEW.confirmed THEN RAISE EXCEPTION 'Only confirmed players can receive a no-show penalty.'; END IF;
 RETURN NEW; END $$;
DROP FUNCTION public.confirm_registration_payment(uuid, date, text);

-- 3. Thulli: money members give to charity. Kept apart from fees, so it never changes what anyone owes.
CREATE TABLE public.thulli_contributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  amount numeric(10,2) NOT NULL CHECK (amount > 0),
  contribution_date date NOT NULL DEFAULT CURRENT_DATE,
  method text NOT NULL DEFAULT 'Cash' CHECK (method IN ('Cash', 'Bank transfer', 'Other')),
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX thulli_member_date_idx ON public.thulli_contributions (member_id, contribution_date DESC, id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.thulli_contributions TO authenticated;
GRANT ALL ON public.thulli_contributions TO service_role;
ALTER TABLE public.thulli_contributions ENABLE ROW LEVEL SECURITY;
-- Members see only what they gave themselves. Only admins can add, change or remove a record.
CREATE POLICY thulli_read ON public.thulli_contributions FOR SELECT TO authenticated
  USING (member_id = (SELECT public.my_member_id()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY thulli_insert ON public.thulli_contributions FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY thulli_update ON public.thulli_contributions FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY thulli_delete ON public.thulli_contributions FOR DELETE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

-- Linking removes the extra registration, so it is refused when that one has Thulli records too.
CREATE OR REPLACE FUNCTION public.link_member_account(_registration_id uuid, _member_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  registration public.members;
  person public.members;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admin access required.'; END IF;
  PERFORM id FROM public.members WHERE id IN (_registration_id, _member_id) ORDER BY id FOR UPDATE;
  SELECT * INTO registration FROM public.members WHERE id = _registration_id;
  SELECT * INTO person FROM public.members WHERE id = _member_id;
  IF registration.id IS NULL OR person.id IS NULL THEN RAISE EXCEPTION 'Member not found.'; END IF;
  IF registration.user_id IS NULL THEN RAISE EXCEPTION 'This registration has no account to link.'; END IF;
  IF person.user_id IS NOT NULL THEN RAISE EXCEPTION 'That member already has an account.'; END IF;
  IF person.status = 'rejected' THEN RAISE EXCEPTION 'Rejected members cannot be linked.'; END IF;
  -- Unpaid monthly fees are allowed, because the record being kept has its own.
  IF EXISTS (SELECT 1 FROM public.payments WHERE member_id = _registration_id)
    OR EXISTS (SELECT 1 FROM public.charges WHERE member_id = _registration_id AND charge_key NOT LIKE 'monthly:%')
    OR EXISTS (SELECT 1 FROM public.attendance WHERE member_id = _registration_id)
    OR EXISTS (SELECT 1 FROM public.match_players WHERE member_id = _registration_id)
    OR EXISTS (SELECT 1 FROM public.contributions WHERE member_id = _registration_id)
    OR EXISTS (SELECT 1 FROM public.thulli_contributions WHERE member_id = _registration_id)
    OR EXISTS (SELECT 1 FROM public.member_notes WHERE member_id = _registration_id AND notes <> '')
  THEN RAISE EXCEPTION 'This registration already has club records, so it cannot be linked.'; END IF;

  DELETE FROM public.members WHERE id = _registration_id;
  UPDATE public.members SET
    user_id = registration.user_id,
    phone = coalesce(nullif(phone, ''), registration.phone),
    date_of_birth = coalesce(date_of_birth, registration.date_of_birth),
    profession = coalesce(nullif(profession, ''), registration.profession),
    native_place = coalesce(nullif(native_place, ''), registration.native_place),
    local_address = coalesce(nullif(local_address, ''), registration.local_address)
  WHERE id = _member_id;
END $$;
