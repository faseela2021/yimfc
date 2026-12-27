-- Adds blood group and an emergency contact to each member. Apply once, as a database migration.
-- The existing access rules on members cover them: people read only their own record, admins all.
ALTER TABLE public.members
  ADD COLUMN blood_group text NOT NULL DEFAULT ''
    CHECK (blood_group IN ('', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  ADD COLUMN emergency_contact_phone text NOT NULL DEFAULT '' CHECK (char_length(emergency_contact_phone) <= 20),
  ADD COLUMN emergency_contact_relation text NOT NULL DEFAULT '' CHECK (char_length(emergency_contact_relation) <= 40);

-- Members cannot change their own record directly. This lets them save these three details and nothing else.
CREATE FUNCTION public.save_my_emergency_details(_blood_group text, _contact_phone text, _contact_relation text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  contact_phone text := trim(coalesce(_contact_phone, ''));
  contact_relation text := trim(coalesce(_contact_relation, ''));
BEGIN
  IF (contact_phone = '') <> (contact_relation = '') THEN
    RAISE EXCEPTION 'Enter both the emergency contact number and your relation to them.';
  END IF;
  UPDATE public.members SET
    blood_group = coalesce(_blood_group, ''),
    emergency_contact_phone = contact_phone,
    emergency_contact_relation = contact_relation
  WHERE user_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'The club has no member record for this account yet.'; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.save_my_emergency_details(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_my_emergency_details(text, text, text) TO authenticated;

-- Registration also copies the new details. A value that isn't valid is left empty, so it can't block the account.
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  details jsonb := coalesce(NEW.raw_user_meta_data, '{}'::jsonb);
  born date;
  blood text := coalesce(details->>'blood_group', '');
  contact_phone text := left(coalesce(trim(details->>'emergency_contact_phone'), ''), 20);
BEGIN
  -- A date that isn't valid is left empty, so it can't block the account.
  BEGIN
    born := (details->>'date_of_birth')::date;
  EXCEPTION WHEN data_exception THEN
    born := NULL;
  END;
  IF born NOT BETWEEN '1900-01-01' AND CURRENT_DATE THEN born := NULL; END IF;

  IF blood NOT IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') THEN blood := ''; END IF;

  INSERT INTO public.members (
    user_id, full_name, phone, date_of_birth, profession, native_place, local_address,
    blood_group, emergency_contact_phone, emergency_contact_relation
  )
  VALUES (
    NEW.id,
    left(coalesce(nullif(trim(details->>'full_name'), ''), split_part(coalesce(NEW.email, 'Member'), '@', 1)), 80),
    left(coalesce(trim(details->>'phone'), ''), 20),
    born,
    left(coalesce(trim(details->>'profession'), ''), 80),
    left(coalesce(trim(details->>'native_place'), ''), 80),
    left(coalesce(trim(details->>'local_address'), ''), 200),
    blood,
    contact_phone,
    CASE WHEN contact_phone = '' THEN ''
      ELSE left(coalesce(trim(details->>'emergency_contact_relation'), ''), 40) END
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END $$;

-- Linking a registration to an existing record keeps the new details too.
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
    local_address = coalesce(nullif(local_address, ''), registration.local_address),
    blood_group = coalesce(nullif(blood_group, ''), registration.blood_group),
    -- The number and the relation belong together, so they are taken from the same record.
    emergency_contact_phone = CASE WHEN emergency_contact_phone = '' THEN registration.emergency_contact_phone ELSE emergency_contact_phone END,
    emergency_contact_relation = CASE WHEN emergency_contact_phone = '' THEN registration.emergency_contact_relation ELSE emergency_contact_relation END
  WHERE id = _member_id;
END $$;
