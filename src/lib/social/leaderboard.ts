import { getLocalDateInTimezone } from "@/lib/impact/calculate";

export interface LeaderboardEntry {
  user_id: string;
  username: string;
  display_name: string;
  weekly_xp: number;
  is_self: boolean;
}

export interface RankedLeaderboardEntry extends LeaderboardEntry {
  rank: number;
}

/**
 * Returns the Monday (ISO week start) in YYYY-MM-DD for the given local date,
 * matching Postgres date_trunc('week', date)::date.
 */
export function getWeekStartForDate(localDate: string): string {
  const [y, m, d] = localDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  const day = dt.getUTCDay(); // 0 (Sun) .. 6 (Sat)
  const diffToMonday = day === 0 ? -6 : 1 - day;
  dt.setUTCDate(dt.getUTCDate() + diffToMonday);
  return dt.toISOString().slice(0, 10);
}

export function getCurrentWeekStart(timezone = "Asia/Kolkata"): string {
  return getWeekStartForDate(getLocalDateInTimezone(timezone));
}

export function assignLeaderboardRanks(
  entries: LeaderboardEntry[],
): RankedLeaderboardEntry[] {
  const sorted = [...entries].sort((a, b) => {
    if (b.weekly_xp !== a.weekly_xp) return b.weekly_xp - a.weekly_xp;
    return a.username.localeCompare(b.username);
  });

  return sorted.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}
