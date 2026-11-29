"use client";

import Link from "next/link";
import { Trophy, UserPlus } from "lucide-react";
import type { RankedLeaderboardEntry } from "@/lib/social/leaderboard";

export type LeaderboardScope = "friends" | "global";

interface FriendsLeaderboardCardProps {
  entries: RankedLeaderboardEntry[];
  scope: LeaderboardScope;
  onChangeScope: (next: LeaderboardScope) => void;
  loading: boolean;
}

function getRankBadgeColor(rank: number): string {
  if (rank === 1) return "bg-[#F6E6C2] text-[#7A530B]";
  if (rank === 2) return "bg-[#E6DDF2] text-[#5D3C8A]";
  if (rank === 3) return "bg-[#F7DDD8] text-[#B5412C]";
  return "bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]";
}

export function FriendsLeaderboardCard({
  entries,
  scope,
  onChangeScope,
  loading,
}: FriendsLeaderboardCardProps) {
  const visible = entries.slice(0, 5);

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-[#E8CEB7]/75 bg-[#F4E5D5]/74 p-5 shadow-[0_6px_28px_rgba(56,43,40,0.08)] backdrop-blur-md">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <Trophy className="h-4 w-4 text-[var(--accent-amber)]" />
            <span>Friends Leaderboard</span>
          </div>

          <div className="inline-flex rounded-full bg-[var(--bg-surface-muted)] p-0.5 text-[11px] font-semibold">
            {(["friends", "global"] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => onChangeScope(opt)}
                className={`rounded-full px-2.5 py-1 capitalize transition ${
                  scope === opt
                    ? "bg-white text-[var(--text-primary)] shadow-2xs"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="mt-4 space-y-2.5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-10 animate-pulse rounded-xl bg-[var(--bg-surface-muted)]"
              />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <p className="mt-5 text-center text-xs text-[var(--text-secondary)]">
            Solo breathing is boring. Add your squad to race this week!
          </p>
        ) : (
          <div className="mt-4 space-y-2">
            {visible.map((row) => {
              const initial = (row.display_name || row.username)
                .charAt(0)
                .toUpperCase();
              return (
                <div
                  key={row.user_id}
                  className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs ${
                    row.is_self
                      ? "bg-[var(--accent-lavender-soft)] font-semibold text-[var(--text-primary)]"
                      : "hover:bg-[var(--bg-surface-muted)]/60"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${getRankBadgeColor(row.rank)}`}
                    >
                      {row.rank}
                    </span>
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                        row.is_self
                          ? "bg-[var(--accent-lavender)] text-white"
                          : "bg-[#3A322F] text-white"
                      }`}
                    >
                      {initial}
                    </span>
                    <span className="truncate">
                      {row.is_self ? "You" : row.display_name}
                    </span>
                  </div>

                  <span className="tabular-nums shrink-0 font-semibold">
                    {row.weekly_xp} XP
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-4 flex justify-center">
        <Link
          href="/friends"
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-lavender-soft)] px-4 py-2 text-xs font-semibold text-[#4B3270] transition hover:opacity-90"
        >
          <UserPlus className="h-3.5 w-3.5" />
          <span>Invite Friends</span>
        </Link>
      </div>
    </div>
  );
}
