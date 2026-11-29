import { getAuthContext } from "@/lib/supabase/auth-context";
import { getLocalDateInTimezone } from "@/lib/impact/calculate";
import {
  QuestsClient,
  type AchievementItem,
} from "@/components/quests/QuestsClient";
import type { QuestItem } from "@/components/dashboard/DailyQuestsCard";

export default async function QuestsPage() {
  const { supabase, user, profile } = await getAuthContext();
  const tz = profile.timezone;
  const localDate = getLocalDateInTimezone(tz);

  const [
    { data: quests },
    { data: completions },
    { data: streakRow },
    { data: xpRows },
    { data: allBadges },
    { data: userBadges },
  ] = await Promise.all([
    supabase
      .from("daily_quests")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("quest_completions")
      .select("quest_id")
      .eq("user_id", user.id)
      .eq("local_date", localDate),
    supabase
      .from("streaks")
      .select("current_streak, longest_streak")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase.from("xp_ledger").select("amount").eq("user_id", user.id),
    supabase.from("achievements").select("*"),
    supabase
      .from("user_achievements")
      .select("achievement_id, unlocked_at")
      .eq("user_id", user.id),
  ]);

  const unlockedMap = new Map(
    (userBadges ?? []).map((u) => [u.achievement_id, u.unlocked_at]),
  );

  const achievements: AchievementItem[] = (allBadges ?? []).map((b) => ({
    id: b.id,
    slug: b.slug,
    title: b.title,
    description: b.description,
    xp_bonus: b.xp_bonus,
    unlocked_at: unlockedMap.get(b.id) ?? null,
  }));

  const totalXp = (xpRows ?? []).reduce((sum, r) => sum + (r.amount ?? 0), 0);

  return (
    <QuestsClient
      displayName={profile.display_name ?? profile.username}
      username={profile.username}
      coarseCity={profile.coarse_city}
      aqiScalePref={profile.aqi_scale_pref === "US_AQI" ? "US_AQI" : "NAQI"}
      timezone={tz}
      quests={(quests ?? []) as QuestItem[]}
      initialCompletedIds={(completions ?? []).map((c) => c.quest_id)}
      initialStreak={streakRow?.current_streak ?? 0}
      longestStreak={streakRow?.longest_streak ?? 0}
      initialTotalXp={totalXp}
      achievements={achievements}
    />
  );
}
