-- Lets an admin charge the monthly fee for a chosen month, to one member or to everyone.
-- The monthly job only charges members who had joined by the 1st, so this covers people who joined
-- during a month and months from before the club used the app. It uses the job's own charge key,
-- so nobody is ever charged twice for the same month. Returns how many members were charged.
CREATE FUNCTION public.charge_monthly_fee(_month date, _member_id uuid DEFAULT NULL) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  first_day date := date_trunc('month', _month)::date;
  charged integer;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admin access required.'; END IF;
  IF first_day IS NULL THEN RAISE EXCEPTION 'Choose a month.'; END IF;
  IF first_day > (now() AT TIME ZONE 'Asia/Riyadh')::date THEN
    RAISE EXCEPTION 'That month has not started yet.';
  END IF;

  INSERT INTO public.charges (member_id, fee_type, amount, due_date, description, charge_key)
  SELECT m.id, 'Monthly Fee', s.monthly_fee, first_day,
    to_char(first_day, 'FMMonth YYYY') || ' membership', 'monthly:' || to_char(first_day, 'YYYY-MM')
  FROM public.members m CROSS JOIN public.club_settings s
  WHERE m.status <> 'rejected'
    -- An admin may pick any month for one person, but "everyone" means those who had joined by then.
    AND (m.id = _member_id OR (_member_id IS NULL AND m.joined_at < first_day + interval '1 month'))
  ON CONFLICT (member_id, charge_key) DO NOTHING;
  GET DIAGNOSTICS charged = ROW_COUNT;
  IF charged = 0 THEN RAISE EXCEPTION 'Nobody was charged. This month has already been charged.'; END IF;
  RETURN charged;
END $$;
REVOKE EXECUTE ON FUNCTION public.charge_monthly_fee(date, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.charge_monthly_fee(date, uuid) TO authenticated;
