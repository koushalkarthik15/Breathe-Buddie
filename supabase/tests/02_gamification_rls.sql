-- Milestone 4: pgTAP RLS and anti-cheat tests for gamification tables
BEGIN;
SELECT plan(4);

SELECT is(
  (SELECT relrowsecurity FROM pg_class WHERE relname = 'xp_ledger' AND relnamespace = 'public'::regnamespace),
  true,
  'RLS enabled on xp_ledger'
);

SELECT is(
  (SELECT relrowsecurity FROM pg_class WHERE relname = 'streaks' AND relnamespace = 'public'::regnamespace),
  true,
  'RLS enabled on streaks'
);

SELECT has_function(
  'public',
  'complete_daily_quest',
  ARRAY['uuid', 'date'],
  'complete_daily_quest RPC exists'
);

SELECT is(
  (SELECT COUNT(*)::integer FROM public.daily_quests WHERE is_bonus = false),
  3,
  '3 core daily quests seeded'
);

SELECT * FROM finish();
ROLLBACK;
