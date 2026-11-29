import { getAuthContext } from "@/lib/supabase/auth-context";
import { getLocalDateInTimezone, getMonthStartDate } from "@/lib/impact/calculate";
import {
  assignLeaderboardRanks,
  getCurrentWeekStart,
  type LeaderboardEntry,
} from "@/lib/social/leaderboard";
import type { DailyPlan } from "@/lib/genai/schemas";
import type { AqiData } from "@/components/dashboard/AqiGaugeCard";
import type { QuestItem } from "@/components/dashboard/DailyQuestsCard";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

interface DashboardBundle {
  aqi: AqiData | null;
  plan: DailyPlan | null;
  quests: QuestItem[];
  completed_quest_ids: string[];
  monthly_co2: number;
  green_actions: number;
  current_streak: number;
  total_xp: number;
  pending_requests: number;
  leaderboard: LeaderboardEntry[];
}

export default async function HomePage() {
  const { supabase, user, profile } = await getAuthContext();
  const tz = profile.timezone;
  const localDate = getLocalDateInTimezone(tz);
  const monthStart = getMonthStartDate(localDate);
  const weekStart = getCurrentWeekStart(tz);

  const { data } = await supabase.rpc("get_dashboard_bundle", {
    p_local_date: localDate,
    p_month_start: monthStart,
    p_week_start: weekStart,
    p_city: profile.coarse_city,
    p_scale: profile.aqi_scale_pref,
    p_commute: profile.lifestyle_json.commute_mode,
    p_workout: profile.lifestyle_json.workout_pref,
    p_household: profile.lifestyle_json.household_type,
  });

  const bundle = (data ?? {}) as Partial<DashboardBundle>;

  return (
    <DashboardClient
      userId={user.id}
      displayName={profile.display_name ?? profile.username}
      username={profile.username}
      initialCity={profile.coarse_city}
      initialScale={profile.aqi_scale_pref}
      timezone={tz}
      initialAqi={bundle.aqi ?? null}
      initialPlan={bundle.plan ?? null}
      initialQuests={Array.isArray(bundle.quests) ? bundle.quests : []}
      initialCompletedQuestIds={
        Array.isArray(bundle.completed_quest_ids)
          ? bundle.completed_quest_ids
          : []
      }
      initialStreak={bundle.current_streak ?? 0}
      initialTotalXp={bundle.total_xp ?? 0}
      initialMonthlyCo2={Number(bundle.monthly_co2 ?? 0)}
      initialGreenActions={bundle.green_actions ?? 0}
      initialPendingRequests={bundle.pending_requests ?? 0}
      initialLbEntries={
        Array.isArray(bundle.leaderboard)
          ? assignLeaderboardRanks(bundle.leaderboard)
          : []
      }
    />
  );
}
