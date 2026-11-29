-- Milestone 5: pgTAP RLS and RPC tests for friendships and leaderboards
BEGIN;
SELECT plan(5);

SELECT is(
  (SELECT relrowsecurity FROM pg_class WHERE relname = 'friendships' AND relnamespace = 'public'::regnamespace),
  true,
  'RLS enabled on public.friendships'
);

SELECT has_function('public', 'send_friend_request', ARRAY['text'], 'send_friend_request RPC exists');
SELECT has_function('public', 'respond_friend_request', ARRAY['uuid', 'text'], 'respond_friend_request RPC exists');
SELECT has_function('public', 'get_my_friendships', ARRAY[]::text[], 'get_my_friendships RPC exists');
SELECT has_function('public', 'get_weekly_leaderboard', ARRAY['text', 'date'], 'get_weekly_leaderboard RPC exists');

SELECT * FROM finish();
ROLLBACK;
