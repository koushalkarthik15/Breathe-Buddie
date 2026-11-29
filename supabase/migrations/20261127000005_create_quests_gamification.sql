-- Milestone 4: Daily Quests, Completions, XP Ledger, Streaks & Achievements

CREATE TABLE IF NOT EXISTS public.daily_quests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  xp_reward integer NOT NULL CHECK (xp_reward > 0),
  co2_saved_kg numeric(6, 2) NOT NULL DEFAULT 0.00,
  category text NOT NULL CHECK (category IN ('commute', 'indoor', 'waste')),
  icon_key text NOT NULL,
  is_bonus boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.quest_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quest_id uuid NOT NULL REFERENCES public.daily_quests(id) ON DELETE CASCADE,
  local_date date NOT NULL,
  xp_awarded integer NOT NULL,
  co2_saved_kg numeric(6, 2) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, quest_id, local_date)
);

CREATE INDEX IF NOT EXISTS idx_quest_completions_user_date
  ON public.quest_completions (user_id, local_date DESC);

CREATE TABLE IF NOT EXISTS public.xp_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount integer NOT NULL CHECK (amount > 0),
  source_type text NOT NULL CHECK (source_type IN ('quest', 'achievement', 'bonus')),
  source_id uuid,
  week_start_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_xp_ledger_user_week
  ON public.xp_ledger (user_id, week_start_date);

CREATE TABLE IF NOT EXISTS public.streaks (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  current_streak integer NOT NULL DEFAULT 0,
  longest_streak integer NOT NULL DEFAULT 0,
  last_completed_date date,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  xp_bonus integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.user_achievements (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id uuid NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, achievement_id)
);

-- Enable RLS on all 6 tables
ALTER TABLE public.daily_quests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quest_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;

-- Read-only policies for authenticated users; zero client write policies
CREATE POLICY "daily_quests_select_active"
  ON public.daily_quests FOR SELECT
  TO authenticated
  USING (is_active = true);

CREATE POLICY "quest_completions_select_own"
  ON public.quest_completions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "xp_ledger_select_own"
  ON public.xp_ledger FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "streaks_select_own"
  ON public.streaks FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "achievements_select_all"
  ON public.achievements FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "user_achievements_select_own"
  ON public.user_achievements FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Seed core + bonus daily quests
INSERT INTO public.daily_quests (slug, title, description, xp_reward, co2_saved_kg, category, icon_key, is_bonus, sort_order)
VALUES
  ('cleaner_commute', 'Take a cleaner commute', 'Pick metro, bus, carpool, or walking over a solo cab/car ride.', 100, 1.70, 'commute', 'metro', false, 1),
  ('indoor_air_check', 'Check your indoor air quality', 'Close peak-hour drafts and run ventilation/purifier smartly.', 50, 0.15, 'indoor', 'window', false, 2),
  ('reusable_bottle', 'Choose reusable bottle today', 'Skip single-use plastic bottles during your workday or commute.', 50, 0.08, 'waste', 'bottle', false, 3),
  ('walk_errand', 'Walk or cycle a short errand', 'Swap a short <3 km motor trip for walking or cycling.', 75, 0.63, 'commute', 'walk', true, 4),
  ('wipe_indoor_dust', 'Wet-wipe surfaces & mist plants', 'Reduce indoor resuspended dust without dry sweeping.', 40, 0.10, 'indoor', 'plant', true, 5)
ON CONFLICT (slug) DO NOTHING;

-- Seed achievements
INSERT INTO public.achievements (slug, title, description, xp_bonus)
VALUES
  ('eco_champion', 'Eco Champion', 'Complete 3 core quests in a single day.', 50),
  ('streak_3', '3-Day Clean Streak', 'Maintain a clean-air quest streak for 3 consecutive days.', 75),
  ('streak_7', '7-Day Smog Warrior', 'Maintain a clean-air quest streak for 7 consecutive days.', 150)
ON CONFLICT (slug) DO NOTHING;
