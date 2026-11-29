"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Ban,
  Check,
  Loader2,
  Search,
  Shield,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { AqiScale } from "@/lib/aqi/normalize";
import {
  assignLeaderboardRanks,
  getCurrentWeekStart,
  type LeaderboardEntry,
  type RankedLeaderboardEntry,
} from "@/lib/social/leaderboard";
import { AppShell } from "@/components/layout/AppShell";
import {
  FriendsLeaderboardCard,
  type LeaderboardScope,
} from "@/components/dashboard/FriendsLeaderboardCard";

export interface FriendshipRow {
  friendship_id: string;
  status: "pending" | "accepted" | "declined" | "blocked";
  direction: "incoming" | "outgoing";
  other_user_id: string;
  username: string;
  display_name: string | null;
  coarse_city: string;
}

interface SearchResult {
  id: string;
  username: string;
  display_name: string | null;
  coarse_city: string;
}

interface FriendsClientProps {
  userId: string;
  displayName: string;
  username: string;
  coarseCity: string;
  aqiScalePref: AqiScale;
  timezone?: string;
  initialOptIn: boolean;
  initialFriendships: FriendshipRow[];
  initialLbEntries?: RankedLeaderboardEntry[];
}

export function FriendsClient({
  userId,
  displayName,
  username,
  coarseCity,
  aqiScalePref,
  timezone = "Asia/Kolkata",
  initialOptIn,
  initialFriendships,
  initialLbEntries = [],
}: FriendsClientProps) {
  const [friendships, setFriendships] =
    useState<FriendshipRow[]>(initialFriendships);
  const [optIn, setOptIn] = useState(initialOptIn);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [lbScope, setLbScope] = useState<LeaderboardScope>("friends");
  const [lbEntries, setLbEntries] =
    useState<RankedLeaderboardEntry[]>(initialLbEntries);
  const [lbLoading, setLbLoading] = useState(false);

  const loadLeaderboard = useCallback(
    async (scope: LeaderboardScope) => {
      setLbLoading(true);
      const supabase = createClient();
      const weekStart = getCurrentWeekStart(timezone);
      const { data } = await supabase.rpc("get_weekly_leaderboard", {
        p_scope: scope,
        p_week_start: weekStart,
      });
      if (Array.isArray(data)) {
        setLbEntries(assignLeaderboardRanks(data as LeaderboardEntry[]));
      }
      setLbLoading(false);
    },
    [timezone],
  );

  useEffect(() => {
    if (lbScope === "friends" && initialLbEntries.length > 0) return;
    void loadLeaderboard(lbScope);
  }, [initialLbEntries.length, lbScope, loadLeaderboard]);

  const refreshFriendships = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase.rpc("get_my_friendships");
    if (Array.isArray(data)) {
      setFriendships(data as FriendshipRow[]);
    }
  }, []);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`friendships-user-${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "friendships" },
        () => {
          void refreshFriendships();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [refreshFriendships, userId]);

  useEffect(() => {
    const clean = query.trim().toLowerCase();
    if (clean.length < 2) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      const supabase = createClient();
      const { data } = await supabase.rpc("search_profiles_by_username", {
        p_query: clean,
      });
      setResults((data ?? []) as SearchResult[]);
      setSearching(false);
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  async function handleSendRequest(targetUsername: string) {
    setBusyId(targetUsername);
    setFeedback(null);
    const supabase = createClient();
    const { error } = await supabase.rpc("send_friend_request", {
      p_target_username: targetUsername,
    });
    if (error) {
      setFeedback(error.message);
    } else {
      setFeedback(`Friend request sent to @${targetUsername}`);
      await refreshFriendships();
    }
    setBusyId(null);
  }

  async function handleRespond(
    friendshipId: string,
    action: "accept" | "decline" | "cancel" | "remove" | "block",
  ) {
    setBusyId(friendshipId);
    setFeedback(null);
    const supabase = createClient();
    const { error } = await supabase.rpc("respond_friend_request", {
      p_friendship_id: friendshipId,
      p_action: action,
    });
    if (error) {
      setFeedback(error.message);
    } else {
      await Promise.all([refreshFriendships(), loadLeaderboard(lbScope)]);
    }
    setBusyId(null);
  }

  async function handleToggleOptIn() {
    const next = !optIn;
    setOptIn(next);
    const supabase = createClient();
    await supabase
      .from("profiles")
      .update({ leaderboard_opt_in: next })
      .eq("id", userId);
  }

  const incoming = friendships.filter(
    (f) => f.status === "pending" && f.direction === "incoming",
  );
  const outgoing = friendships.filter(
    (f) => f.status === "pending" && f.direction === "outgoing",
  );
  const accepted = friendships.filter((f) => f.status === "accepted");
  const blocked = friendships.filter((f) => f.status === "blocked");

  const relationByUserId = new Map(
    friendships.map((f) => [f.other_user_id, f]),
  );

  return (
    <AppShell
      displayName={displayName}
      username={username}
      coarseCity={coarseCity}
      aqiScalePref={aqiScalePref}
      pendingRequestsCount={incoming.length}
    >
      <div className="max-w-4xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif-display text-3xl font-semibold sm:text-4xl">
              Your{" "}
              <span className="italic text-[var(--accent-lavender)]">
                Squad
              </span>
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Find friends by username and compete on the weekly clean-air
              leaderboard.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleToggleOptIn()}
            className="inline-flex items-center gap-2 rounded-full border border-[#E8DACB] bg-[#FAF4ED]/90 px-4 py-2 text-xs font-semibold shadow-2xs"
          >
            <Shield className="h-3.5 w-3.5 text-[var(--accent-lavender)]" />
            <span>
              Global Leaderboard: {optIn ? "Visible" : "Hidden"}
            </span>
          </button>
        </div>

        {feedback && (
          <p className="rounded-xl bg-[var(--accent-lavender-soft)] px-4 py-2.5 text-xs font-medium text-[var(--text-primary)]">
            {feedback}
          </p>
        )}

        {/* Weekly Leaderboard */}
        <FriendsLeaderboardCard
          entries={lbEntries}
          scope={lbScope}
          onChangeScope={setLbScope}
          loading={lbLoading}
        />

        {/* Username Search */}
        <section className="rounded-2xl border border-[#E8CEB7] bg-[#FAF4ED] p-5 shadow-[0_4px_20px_rgba(56,43,40,0.05)]">
          <label
            htmlFor="friend-search"
            className="text-sm font-semibold text-[var(--text-primary)]"
          >
            Find Friends by Username
          </label>
          <div className="relative mt-2">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-[var(--text-secondary)]" />
            <input
              id="friend-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search @username (min 2 chars)..."
              className="w-full rounded-xl border border-[#DDD0C2] bg-white py-2.5 pl-10 pr-10 text-sm outline-none focus:border-[var(--accent-lavender)]"
            />
            {searching && (
              <Loader2 className="absolute right-3.5 top-3 h-4 w-4 animate-spin text-[var(--text-secondary)]" />
            )}
          </div>

          {results.length > 0 && (
            <div className="mt-3 divide-y divide-[#E8DACB]">
              {results.map((u) => {
                const rel = relationByUserId.get(u.id);
                return (
                  <div
                    key={u.id}
                    className="flex items-center justify-between py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold">
                        {u.display_name ?? u.username}{" "}
                        <span className="font-normal text-[var(--text-secondary)]">
                          @{u.username}
                        </span>
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {u.coarse_city}
                      </p>
                    </div>

                    {rel?.status === "accepted" ? (
                      <span className="rounded-full bg-[var(--accent-sage)] px-3 py-1 font-semibold text-[#2E5A27]">
                        Friends
                      </span>
                    ) : rel?.status === "pending" ? (
                      <span className="rounded-full bg-[var(--bg-surface-muted)] px-3 py-1 font-medium text-[var(--text-secondary)]">
                        Pending
                      </span>
                    ) : rel?.status === "blocked" ? (
                      <span className="rounded-full bg-[#FCECE9] px-3 py-1 font-medium text-[var(--accent-terracotta)]">
                        Blocked
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === u.username}
                        onClick={() => void handleSendRequest(u.username)}
                        className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-lavender)] px-3 py-1.5 font-semibold text-white"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        Add
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Incoming Requests */}
        {incoming.length > 0 && (
          <section className="rounded-2xl border border-[#E8DACB] bg-[#FAF4ED]/90 p-5 shadow-xs">
            <h2 className="text-sm font-semibold">
              Incoming Requests ({incoming.length})
            </h2>
            <div className="mt-3 divide-y divide-[#E8DACB]">
              {incoming.map((f) => (
                <div
                  key={f.friendship_id}
                  className="flex items-center justify-between py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold">
                      {f.display_name ?? f.username}{" "}
                      <span className="font-normal text-[var(--text-secondary)]">
                        @{f.username}
                      </span>
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {f.coarse_city}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busyId === f.friendship_id}
                      onClick={() => void handleRespond(f.friendship_id, "accept")}
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-sage)] px-3 py-1.5 font-semibold text-[#2E5A27]"
                    >
                      <Check className="h-3.5 w-3.5" /> Accept
                    </button>
                    <button
                      type="button"
                      disabled={busyId === f.friendship_id}
                      onClick={() => void handleRespond(f.friendship_id, "decline")}
                      className="rounded-full bg-[var(--bg-surface-muted)] p-1.5 text-[var(--text-secondary)]"
                      aria-label="Decline request"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busyId === f.friendship_id}
                      onClick={() => void handleRespond(f.friendship_id, "block")}
                      className="rounded-full bg-[#FCECE9] p-1.5 text-[var(--accent-terracotta)]"
                      aria-label="Block user"
                    >
                      <Ban className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Accepted Friends */}
        <section className="rounded-2xl border border-[#E8CEB7] bg-[#FAF4ED] p-5 shadow-[0_4px_20px_rgba(56,43,40,0.05)]">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Users className="h-4 w-4 text-[var(--accent-lavender)]" />
            <span>Friends ({accepted.length})</span>
          </div>
          {accepted.length === 0 ? (
            <p className="mt-3 text-xs text-[var(--text-secondary)]">
              No friends added yet. Search a username above to connect!
            </p>
          ) : (
            <div className="mt-3 divide-y divide-[#E8DACB]">
              {accepted.map((f) => (
                <div
                  key={f.friendship_id}
                  className="flex items-center justify-between py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold">
                      {f.display_name ?? f.username}{" "}
                      <span className="font-normal text-[var(--text-secondary)]">
                        @{f.username}
                      </span>
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {f.coarse_city}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === f.friendship_id}
                      onClick={() => void handleRespond(f.friendship_id, "remove")}
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-surface-muted)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)]"
                    >
                      <UserMinus className="h-3 w-3" /> Remove
                    </button>
                    <button
                      type="button"
                      disabled={busyId === f.friendship_id}
                      onClick={() => void handleRespond(f.friendship_id, "block")}
                      className="inline-flex items-center gap-1 rounded-full bg-[#FCECE9] px-2.5 py-1 text-[11px] font-medium text-[var(--accent-terracotta)]"
                    >
                      <Ban className="h-3 w-3" /> Block
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {outgoing.length > 0 && (
            <div className="mt-5 border-t border-[#E8DACB] pt-4">
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                Sent Requests ({outgoing.length})
              </p>
              <div className="mt-2 space-y-2">
                {outgoing.map((f) => (
                  <div
                    key={f.friendship_id}
                    className="flex items-center justify-between text-xs"
                  >
                    <span>@{f.username}</span>
                    <button
                      type="button"
                      disabled={busyId === f.friendship_id}
                      onClick={() =>
                        void handleRespond(f.friendship_id, "cancel")
                      }
                      className="text-[11px] font-semibold text-[var(--accent-terracotta)] hover:underline"
                    >
                      Cancel
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {blocked.length > 0 && (
            <p className="mt-4 text-[11px] text-[var(--text-secondary)]">
              Blocked users: {blocked.length}
            </p>
          )}
        </section>
      </div>
    </AppShell>
  );
}
