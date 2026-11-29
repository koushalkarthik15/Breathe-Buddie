-- Milestone 5: SECURITY DEFINER RPCs for Friendships and Weekly Leaderboards

CREATE OR REPLACE FUNCTION public.send_friend_request(p_target_username text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_me uuid := auth.uid();
  v_target uuid;
  v_existing public.friendships%ROWTYPE;
  v_new_id uuid;
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT id INTO v_target
  FROM public.profiles
  WHERE username = lower(trim(p_target_username))
    AND onboarding_completed = true;

  IF v_target IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  IF v_target = v_me THEN
    RAISE EXCEPTION 'Cannot send friend request to yourself';
  END IF;

  SELECT * INTO v_existing
  FROM public.friendships
  WHERE LEAST(requester_id, addressee_id) = LEAST(v_me, v_target)
    AND GREATEST(requester_id, addressee_id) = GREATEST(v_me, v_target)
  FOR UPDATE;

  IF FOUND THEN
    IF v_existing.status = 'blocked' THEN
      RAISE EXCEPTION 'Cannot send request to this user';
    ELSIF v_existing.status = 'accepted' THEN
      RETURN jsonb_build_object('status', 'accepted', 'friendship_id', v_existing.id);
    ELSIF v_existing.status = 'pending' THEN
      -- If the other user already sent us a pending request, auto-accept
      IF v_existing.requester_id = v_target THEN
        UPDATE public.friendships
        SET status = 'accepted'
        WHERE id = v_existing.id;
        RETURN jsonb_build_object('status', 'accepted', 'friendship_id', v_existing.id);
      END IF;
      RETURN jsonb_build_object('status', 'pending', 'friendship_id', v_existing.id);
    ELSE
      -- Re-open previously declined relationship
      UPDATE public.friendships
      SET requester_id = v_me, addressee_id = v_target, status = 'pending'
      WHERE id = v_existing.id;
      RETURN jsonb_build_object('status', 'pending', 'friendship_id', v_existing.id);
    END IF;
  END IF;

  INSERT INTO public.friendships (requester_id, addressee_id, status)
  VALUES (v_me, v_target, 'pending')
  RETURNING id INTO v_new_id;

  RETURN jsonb_build_object('status', 'pending', 'friendship_id', v_new_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.respond_friend_request(
  p_friendship_id uuid,
  p_action text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_me uuid := auth.uid();
  v_row public.friendships%ROWTYPE;
  v_other uuid;
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_action NOT IN ('accept', 'decline', 'cancel', 'remove', 'block') THEN
    RAISE EXCEPTION 'Invalid action';
  END IF;

  SELECT * INTO v_row
  FROM public.friendships
  WHERE id = p_friendship_id
    AND (requester_id = v_me OR addressee_id = v_me)
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Friendship not found';
  END IF;

  v_other := CASE WHEN v_row.requester_id = v_me THEN v_row.addressee_id ELSE v_row.requester_id END;

  IF p_action IN ('accept', 'decline') THEN
    IF v_row.addressee_id <> v_me OR v_row.status <> 'pending' THEN
      RAISE EXCEPTION 'Only the recipient can accept or decline a pending request';
    END IF;
    UPDATE public.friendships
    SET status = CASE WHEN p_action = 'accept' THEN 'accepted' ELSE 'declined' END
    WHERE id = v_row.id;
    RETURN jsonb_build_object('status', CASE WHEN p_action = 'accept' THEN 'accepted' ELSE 'declined' END);

  ELSIF p_action = 'cancel' THEN
    IF v_row.requester_id <> v_me OR v_row.status <> 'pending' THEN
      RAISE EXCEPTION 'Only the sender can cancel a pending request';
    END IF;
    DELETE FROM public.friendships WHERE id = v_row.id;
    RETURN jsonb_build_object('status', 'cancelled');

  ELSIF p_action = 'remove' THEN
    IF v_row.status <> 'accepted' THEN
      RAISE EXCEPTION 'Not currently friends';
    END IF;
    DELETE FROM public.friendships WHERE id = v_row.id;
    RETURN jsonb_build_object('status', 'removed');

  ELSE -- block
    UPDATE public.friendships
    SET requester_id = v_me, addressee_id = v_other, status = 'blocked'
    WHERE id = v_row.id;
    RETURN jsonb_build_object('status', 'blocked');
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_my_friendships()
RETURNS TABLE (
  friendship_id uuid,
  status text,
  direction text,
  other_user_id uuid,
  username text,
  display_name text,
  coarse_city text
)
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_me uuid := auth.uid();
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  RETURN QUERY
  SELECT
    f.id AS friendship_id,
    f.status,
    CASE WHEN f.requester_id = v_me THEN 'outgoing' ELSE 'incoming' END AS direction,
    p.id AS other_user_id,
    p.username,
    p.display_name,
    p.coarse_city
  FROM public.friendships f
  JOIN public.profiles p
    ON p.id = CASE WHEN f.requester_id = v_me THEN f.addressee_id ELSE f.requester_id END
  WHERE (f.requester_id = v_me OR f.addressee_id = v_me)
    AND NOT (f.status = 'blocked' AND f.addressee_id = v_me)
  ORDER BY f.updated_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_weekly_leaderboard(
  p_scope text DEFAULT 'friends',
  p_week_start date DEFAULT date_trunc('week', CURRENT_DATE)::date
)
RETURNS TABLE (
  user_id uuid,
  username text,
  display_name text,
  weekly_xp integer,
  is_self boolean
)
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_me uuid := auth.uid();
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_scope NOT IN ('friends', 'global') THEN
    RAISE EXCEPTION 'Invalid leaderboard scope';
  END IF;

  IF p_scope = 'friends' THEN
    RETURN QUERY
    WITH friend_ids AS (
      SELECT v_me AS uid
      UNION
      SELECT CASE WHEN f.requester_id = v_me THEN f.addressee_id ELSE f.requester_id END AS uid
      FROM public.friendships f
      WHERE (f.requester_id = v_me OR f.addressee_id = v_me)
        AND f.status = 'accepted'
    )
    SELECT
      p.id AS user_id,
      p.username,
      COALESCE(p.display_name, p.username) AS display_name,
      COALESCE(SUM(x.amount), 0)::integer AS weekly_xp,
      (p.id = v_me) AS is_self
    FROM friend_ids fi
    JOIN public.profiles p ON p.id = fi.uid
    LEFT JOIN public.xp_ledger x
      ON x.user_id = p.id AND x.week_start_date = p_week_start
    GROUP BY p.id, p.username, p.display_name
    ORDER BY weekly_xp DESC, p.username ASC;
  ELSE
    RETURN QUERY
    SELECT
      p.id AS user_id,
      p.username,
      COALESCE(p.display_name, p.username) AS display_name,
      COALESCE(SUM(x.amount), 0)::integer AS weekly_xp,
      (p.id = v_me) AS is_self
    FROM public.profiles p
    LEFT JOIN public.xp_ledger x
      ON x.user_id = p.id AND x.week_start_date = p_week_start
    WHERE p.onboarding_completed = true
      AND p.username IS NOT NULL
      AND (p.leaderboard_opt_in = true OR p.id = v_me)
      AND NOT EXISTS (
        SELECT 1 FROM public.friendships f
        WHERE f.status = 'blocked'
          AND LEAST(f.requester_id, f.addressee_id) = LEAST(v_me, p.id)
          AND GREATEST(f.requester_id, f.addressee_id) = GREATEST(v_me, p.id)
      )
    GROUP BY p.id, p.username, p.display_name
    ORDER BY weekly_xp DESC, p.username ASC
    LIMIT 50;
  END IF;
END;
$$;
