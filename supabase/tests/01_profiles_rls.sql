-- Milestone 1: pgTAP RLS and constraint tests for public.profiles
BEGIN;
SELECT plan(4);

-- 1. RLS is enabled on public.profiles
SELECT is(
  (SELECT relrowsecurity FROM pg_class WHERE relname = 'profiles' AND relnamespace = 'public'::regnamespace),
  true,
  'RLS must be enabled on public.profiles'
);

-- 2. Username format constraint rejects uppercase and special chars
SELECT throws_ok(
  $$ INSERT INTO public.profiles (id, username) VALUES (gen_random_uuid(), 'Bad-Name!') $$,
  NULL,
  'username_format constraint rejects invalid usernames'
);

-- 3. aqi_scale_pref constraint rejects invalid scales
SELECT throws_ok(
  $$ INSERT INTO public.profiles (id, aqi_scale_pref) VALUES (gen_random_uuid(), 'EU_AQI') $$,
  NULL,
  'aqi_scale_pref constraint only allows NAQI or US_AQI'
);

-- 4. search_profiles_by_username function exists
SELECT has_function(
  'public',
  'search_profiles_by_username',
  ARRAY['text'],
  'search_profiles_by_username RPC exists'
);

SELECT * FROM finish();
ROLLBACK;
