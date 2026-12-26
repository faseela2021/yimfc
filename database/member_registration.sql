-- The club does not store playing positions. Without this, every new member would be recorded as "Midfielder".
ALTER TABLE public.members ALTER COLUMN position SET DEFAULT '';

-- Personal details. The existing access rules on members cover them: people read only their own record, admins manage all.
ALTER TABLE public.members
  ADD COLUMN date_of_birth date CHECK (date_of_birth >= '1900-01-01'),
  ADD COLUMN profession text NOT NULL DEFAULT '',
  ADD COLUMN native_place text NOT NULL DEFAULT '',
  ADD COLUMN local_address text NOT NULL DEFAULT '';

-- Creates a pending member record whenever someone registers.
-- Status, payment and role are never read from the registration form, because anyone can send any value.
CREATE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  details jsonb := coalesce(NEW.raw_user_meta_data, '{}'::jsonb);
  born date;
BEGIN
  -- A date that isn't valid is left empty, so it can't block the account.
  BEGIN
    born := (details->>'date_of_birth')::date;
  EXCEPTION WHEN data_exception THEN
    born := NULL;
  END;
  IF born NOT BETWEEN '1900-01-01' AND CURRENT_DATE THEN born := NULL; END IF;

  INSERT INTO public.members (user_id, full_name, phone, date_of_birth, profession, native_place, local_address)
  VALUES (
    NEW.id,
    left(coalesce(nullif(trim(details->>'full_name'), ''), split_part(coalesce(NEW.email, 'Member'), '@', 1)), 80),
    left(coalesce(trim(details->>'phone'), ''), 20),
    born,
    left(coalesce(trim(details->>'profession'), ''), 80),
    left(coalesce(trim(details->>'native_place'), ''), 80),
    left(coalesce(trim(details->>'local_address'), ''), 200)
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
