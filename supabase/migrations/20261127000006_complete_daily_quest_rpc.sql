-- Milestone 4: Atomic SECURITY DEFINER RPCs for Quest Completion & Impact Summary

CREATE OR REPLACE FUNCTION public.complete_daily_quest(
  p_quest_id uuid,
  p_local_date date
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_quest public.daily_quests%ROWTYPE;
  v_inserted_id uuid;
  v_week_start date;
  v_streak public.streaks%ROWTYPE;
  v_new_streak integer;
  v_longest integer;
  v_core_today integer;
  v_unlocked text[] := ARRAY[]::text[];
  v_ach_id uuid;
  v_ach_bonus integer;
  v_total_xp integer;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Guard against backdating/future-dating exploits
  IF p_local_date < (CURRENT_DATE - 1) OR p_local_date > (CURRENT_DATE + 1) THEN
    RAISE EXCEPTION 'Invalid quest completion date';
  END IF;

  SELECT * INTO v_quest
  FROM public.daily_quests
  WHERE id = p_quest_id AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Quest not found or inactive';
  END IF;

  INSERT INTO public.quest_completions (user_id, quest_id, local_date, xp_awarded, co2_saved_kg)
  VALUES (v_user_id, v_quest.id, p_local_date, v_quest.xp_reward, v_quest.co2_saved_kg)
  ON CONFLICT (user_id, quest_id, local_date) DO NOTHING
  RETURNING id INTO v_inserted_id;

  IF v_inserted_id IS NULL THEN
    SELECT COALESCE(SUM(amount), 0)::integer INTO v_total_xp
    FROM public.xp_ledger WHERE user_id = v_user_id;

    SELECT current_streak INTO v_new_streak
    FROM public.streaks WHERE user_id = v_user_id;

    RETURN jsonb_build_object(
      'awarded', false,
      'already_completed', true,
      'xp_awarded', 0,
      'total_xp', COALESCE(v_total_xp, 0),
      'current_streak', COALESCE(v_new_streak, 0),
      'unlocked_badges', v_unlocked
    );
  END IF;

  v_week_start := date_trunc('week', p_local_date)::date;

  -- Record XP
  INSERT INTO public.xp_ledger (user_id, amount, source_type, source_id, week_start_date)
  VALUES (v_user_id, v_quest.xp_reward, 'quest', v_inserted_id, v_week_start);

  -- Update streak deterministically
  SELECT * INTO v_streak FROM public.streaks WHERE user_id = v_user_id FOR UPDATE;
  IF NOT FOUND THEN
    v_new_streak := 1;
    v_longest := 1;
    INSERT INTO public.streaks (user_id, current_streak, longest_streak, last_completed_date)
    VALUES (v_user_id, v_new_streak, v_longest, p_local_date);
  ELSE
    IF v_streak.last_completed_date = p_local_date THEN
      v_new_streak := v_streak.current_streak;
    ELSIF v_streak.last_completed_date = (p_local_date - 1) THEN
      v_new_streak := v_streak.current_streak + 1;
    ELSE
      v_new_streak := 1;
    END IF;
    v_longest := GREATEST(v_streak.longest_streak, v_new_streak);
    UPDATE public.streaks
    SET current_streak = v_new_streak,
        longest_streak = v_longest,
        last_completed_date = GREATEST(COALESCE(last_completed_date, p_local_date), p_local_date),
        updated_at = now()
    WHERE user_id = v_user_id;
  END IF;

  -- Check Eco Champion (3 quests completed today)
  SELECT COUNT(*)::integer INTO v_core_today
  FROM public.quest_completions
  WHERE user_id = v_user_id AND local_date = p_local_date;

  IF v_core_today >= 3 THEN
    SELECT id, xp_bonus INTO v_ach_id, v_ach_bonus FROM public.achievements WHERE slug = 'eco_champion';
    IF v_ach_id IS NOT NULL THEN
      INSERT INTO public.user_achievements (user_id, achievement_id)
      VALUES (v_user_id, v_ach_id)
      ON CONFLICT DO NOTHING;
      IF FOUND THEN
        v_unlocked := array_append(v_unlocked, 'eco_champion');
        IF v_ach_bonus > 0 THEN
          INSERT INTO public.xp_ledger (user_id, amount, source_type, source_id, week_start_date)
          VALUES (v_user_id, v_ach_bonus, 'achievement', v_ach_id, v_week_start);
        END IF;
      END IF;
    END IF;
  END IF;

  -- Check 3-day & 7-day streak badges
  IF v_new_streak >= 3 THEN
    SELECT id, xp_bonus INTO v_ach_id, v_ach_bonus FROM public.achievements WHERE slug = 'streak_3';
    IF v_ach_id IS NOT NULL THEN
      INSERT INTO public.user_achievements (user_id, achievement_id)
      VALUES (v_user_id, v_ach_id) ON CONFLICT DO NOTHING;
      IF FOUND THEN
        v_unlocked := array_append(v_unlocked, 'streak_3');
        IF v_ach_bonus > 0 THEN
          INSERT INTO public.xp_ledger (user_id, amount, source_type, source_id, week_start_date)
          VALUES (v_user_id, v_ach_bonus, 'achievement', v_ach_id, v_week_start);
        END IF;
      END IF;
    END IF;
  END IF;

  IF v_new_streak >= 7 THEN
    SELECT id, xp_bonus INTO v_ach_id, v_ach_bonus FROM public.achievements WHERE slug = 'streak_7';
    IF v_ach_id IS NOT NULL THEN
      INSERT INTO public.user_achievements (user_id, achievement_id)
      VALUES (v_user_id, v_ach_id) ON CONFLICT DO NOTHING;
      IF FOUND THEN
        v_unlocked := array_append(v_unlocked, 'streak_7');
        IF v_ach_bonus > 0 THEN
          INSERT INTO public.xp_ledger (user_id, amount, source_type, source_id, week_start_date)
          VALUES (v_user_id, v_ach_bonus, 'achievement', v_ach_id, v_week_start);
        END IF;
      END IF;
    END IF;
  END IF;

  SELECT COALESCE(SUM(amount), 0)::integer INTO v_total_xp
  FROM public.xp_ledger WHERE user_id = v_user_id;

  RETURN jsonb_build_object(
    'awarded', true,
    'already_completed', false,
    'xp_awarded', v_quest.xp_reward,
    'total_xp', v_total_xp,
    'current_streak', v_new_streak,
    'unlocked_badges', v_unlocked
  );
END;
$$;
