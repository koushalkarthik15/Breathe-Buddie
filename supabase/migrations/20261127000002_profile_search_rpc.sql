-- Milestone 1: Safe username availability check and public profile search RPCs

CREATE OR REPLACE FUNCTION public.is_username_available(p_username text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_clean text := lower(trim(p_username));
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF v_clean !~ '^[a-z0-9_]{3,20}$' THEN
    RETURN false;
  END IF;

  RETURN NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE username = v_clean AND id <> auth.uid()
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.search_profiles_by_username(p_query text)
RETURNS TABLE (
  id uuid,
  username text,
  display_name text,
  coarse_city text
)
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_clean text := lower(trim(p_query));
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF length(v_clean) < 2 THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT p.id, p.username, p.display_name, p.coarse_city
  FROM public.profiles p
  WHERE p.onboarding_completed = true
    AND p.username IS NOT NULL
    AND p.id <> auth.uid()
    AND p.username ILIKE v_clean || '%'
  ORDER BY p.username ASC
  LIMIT 10;
END;
$$;
