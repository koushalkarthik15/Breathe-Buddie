import { getAuthContext } from "@/lib/supabase/auth-context";
import { SettingsClient } from "@/components/settings/SettingsClient";

export default async function SettingsPage() {
  const { supabase, user, profile } = await getAuthContext();
  const { data: streakRow } = await supabase
    .from("streaks")
    .select("current_streak")
    .eq("user_id", user.id)
    .maybeSingle();

  return (
    <SettingsClient
      userId={user.id}
      username={profile.username}
      initialDisplayName={profile.display_name ?? profile.username}
      initialCity={profile.coarse_city}
      initialScale={profile.aqi_scale_pref}
      initialOptIn={profile.leaderboard_opt_in}
      initialLifestyle={profile.lifestyle_json}
      currentStreak={streakRow?.current_streak ?? 0}
    />
  );
}
