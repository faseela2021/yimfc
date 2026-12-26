-- Apply after 1-create-member-at-sign-up.sql. The club pages call these functions.

-- Confirms a member's registration payment: records the fee as charged and paid, then lets them play.
-- Everything happens together or not at all, and confirming twice never charges twice.
CREATE FUNCTION public.confirm_registration_payment(_member_id uuid, _date date, _method text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  person public.members;
  fee numeric;
  new_charge uuid;
  new_payment uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admin access required.'; END IF;
  SELECT * INTO person FROM public.members WHERE id = _member_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Member not found.'; END IF;
  IF person.status = 'rejected' THEN RAISE EXCEPTION 'Rejected members cannot pay a registration fee.'; END IF;
  IF person.registration_paid THEN RETURN; END IF;

  SELECT registration_fee INTO fee FROM public.club_settings WHERE id = 1;
  IF fee > 0 THEN
    INSERT INTO public.charges (member_id, fee_type, amount, due_date, description, charge_key)
    VALUES (_member_id, 'Membership Fee', fee, _date, 'Registration payment', 'registration')
    ON CONFLICT (member_id, charge_key) DO NOTHING
    RETURNING id INTO new_charge;
    IF new_charge IS NOT NULL THEN
      INSERT INTO public.payments (member_id, fee_type, amount, payment_date, method)
      VALUES (_member_id, 'Membership Fee', fee, _date, _method) RETURNING id INTO new_payment;
      INSERT INTO public.payment_allocations (payment_id, charge_id, amount)
      VALUES (new_payment, new_charge, fee);
    END IF;
  END IF;
  UPDATE public.members SET registration_paid = true WHERE id = _member_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.confirm_registration_payment(uuid, date, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_registration_payment(uuid, date, text) TO authenticated;

-- Joins a new registration to the record an admin already added for the same person.
-- An admin has to confirm the match: a phone number or name typed at registration proves nothing.
CREATE FUNCTION public.link_member_account(_registration_id uuid, _member_id uuid) RETURNS void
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
REVOKE EXECUTE ON FUNCTION public.link_member_account(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.link_member_account(uuid, uuid) TO authenticated;

-- The club always keeps at least one admin. Uses the same lock as the three-admin limit.
CREATE FUNCTION public.keep_one_admin() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(91822411);
  IF OLD.role = 'admin' AND (TG_OP = 'DELETE' OR NEW.role <> 'admin')
    AND NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin' AND id <> OLD.id)
  THEN RAISE EXCEPTION 'The club needs at least one admin. Make someone else an admin first.'; END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END $$;
CREATE TRIGGER keep_one_admin BEFORE UPDATE OR DELETE ON public.user_roles
FOR EACH ROW EXECUTE FUNCTION public.keep_one_admin();

-- An admin's membership cannot be rejected while they still have admin access.
CREATE FUNCTION public.protect_admin_member() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'rejected' AND public.has_role(NEW.user_id, 'admin')
  THEN RAISE EXCEPTION 'Remove this member as an admin before rejecting them.'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER protect_admin_member BEFORE UPDATE OF status ON public.members
FOR EACH ROW EXECUTE FUNCTION public.protect_admin_member();

REVOKE EXECUTE ON FUNCTION public.keep_one_admin(), public.protect_admin_member() FROM PUBLIC, anon, authenticated;
