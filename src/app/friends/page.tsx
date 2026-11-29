import { getAuthContext } from "@/lib/supabase/auth-context";
import {
  assignLeaderboardRanks,
  getCurrentWeekStart,
  type LeaderboardEntry,
} from "@/lib/social/leaderboard";
import {
  FriendsClient,
  type FriendshipRow,
} from "@/components/friends/FriendsClient";

export default async function FriendsPage() {
  const { supabase, user, profile } = await getAuthContext();
  const weekStart = getCurrentWeekStart(profile.timezone);
  const [{ data: friendships }, { data: lbRows }] = await Promise.all([
    supabase.rpc("get_my_friendships"),
    supabase.rpc("get_weekly_leaderboard", {
      p_scope: "friends",
      p_week_start: weekStart,
    }),
  ]);

  return (
    <FriendsClient
      userId={user.id}
      displayName={profile.display_name ?? profile.username}
      username={profile.username}
      coarseCity={profile.coarse_city}
      aqiScalePref={profile.aqi_scale_pref}
      timezone={profile.timezone}
      initialOptIn={profile.leaderboard_opt_in}
      initialFriendships={(friendships ?? []) as FriendshipRow[]}
      initialLbEntries={
        Array.isArray(lbRows)
          ? assignLeaderboardRanks(lbRows as LeaderboardEntry[])
          : []
      }
    />
  );
}
