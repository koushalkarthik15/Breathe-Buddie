-- Performance Optimization: Single-round-trip Dashboard Bundle RPC

CREATE OR REPLACE FUNCTION public.get_dashboard_bundle(
  p_local_date date,
  p_month_start date,
  p_week_start date,
  p_city text,
  p_scale text,
  p_commute text,
  p_workout text,
  p_household text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_me uuid := auth.uid();
  v_cache_key text;
  v_aqi jsonb;
  v_band text;
  v_plan_key text;
  v_plan jsonb;
  v_quests jsonb;
  v_completed_ids jsonb;
  v_monthly_co2 numeric;
  v_green_actions integer;
  v_streak integer;
  v_total_xp integer;
  v_pending_requests integer;
  v_leaderboard jsonb;
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  v_cache_key := 'city:' || regexp_replace(lower(trim(COALESCE(p_city, 'delhi'))), '\s+', '-', 'g');

  SELECT to_jsonb(a.*) INTO v_aqi
  FROM public.aqi_cache a
  WHERE a.cache_key = v_cache_key
    AND a.expires_at > now()
  LIMIT 1;

  IF v_aqi IS NOT NULL THEN
    v_band := CASE
      WHEN p_scale = 'US_AQI' THEN v_aqi->>'us_band'
      ELSE v_aqi->>'naqi_band'
    END;

    v_plan_key := lower(trim(COALESCE(p_city, 'delhi')))
      || ':' || lower(COALESCE(v_band, 'poor'))
      || ':' || COALESCE(p_commute, 'metro')
      || ':' || COALESCE(p_workout, 'mixed')
      || ':' || COALESCE(p_household, 'solo')
      || ':' || to_char((now() AT TIME ZONE 'UTC')::date, 'YYYY-MM-DD');

    SELECT d.plan_json INTO v_plan
    FROM public.daily_plan_cache d
    WHERE d.cache_key = v_plan_key
      AND d.expires_at > now()
    LIMIT 1;
  END IF;

  SELECT COALESCE(jsonb_agg(to_jsonb(q.*) ORDER BY q.sort_order ASC), '[]'::jsonb)
  INTO v_quests
  FROM public.daily_quests q
  WHERE q.is_active = true;

  SELECT COALESCE(jsonb_agg(qc.quest_id), '[]'::jsonb)
  INTO v_completed_ids
  FROM public.quest_completions qc
  WHERE qc.user_id = v_me
    AND qc.local_date = p_local_date;

  SELECT
    COALESCE(SUM(qc.co2_saved_kg), 0),
    COUNT(*)::integer
  INTO v_monthly_co2, v_green_actions
  FROM public.quest_completions qc
  WHERE qc.user_id = v_me
    AND qc.local_date >= p_month_start;

  SELECT COALESCE(s.current_streak, 0)
  INTO v_streak
  FROM public.streaks s
  WHERE s.user_id = v_me;

  SELECT COALESCE(SUM(x.amount), 0)::integer
  INTO v_total_xp
  FROM public.xp_ledger x
  WHERE x.user_id = v_me;

  SELECT COUNT(*)::integer
  INTO v_pending_requests
  FROM public.friendships f
  WHERE f.addressee_id = v_me
    AND f.status = 'pending';

  SELECT COALESCE(jsonb_agg(to_jsonb(lb.*)), '[]'::jsonb)
  INTO v_leaderboard
  FROM public.get_weekly_leaderboard('friends', p_week_start) lb;

  RETURN jsonb_build_object(
    'aqi', v_aqi,
    'plan', v_plan,
    'quests', v_quests,
    'completed_quest_ids', v_completed_ids,
    'monthly_co2', v_monthly_co2,
    'green_actions', v_green_actions,
    'current_streak', COALESCE(v_streak, 0),
    'total_xp', COALESCE(v_total_xp, 0),
    'pending_requests', COALESCE(v_pending_requests, 0),
    'leaderboard', v_leaderboard
  );
END;
$$;
