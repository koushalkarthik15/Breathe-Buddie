"use client";

import { useState } from "react";
import { Award, Check, Flame, Loader2, Sparkles, Trophy } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { AqiScale } from "@/lib/aqi/normalize";
import { getLocalDateInTimezone } from "@/lib/impact/calculate";
import { AppShell } from "@/components/layout/AppShell";
import type { QuestItem } from "@/components/dashboard/DailyQuestsCard";

export interface AchievementItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  xp_bonus: number;
  unlocked_at?: string | null;
}

interface QuestsClientProps {
  displayName: string;
  username: string;
  coarseCity: string;
  aqiScalePref: AqiScale;
  timezone: string;
  quests: QuestItem[];
  initialCompletedIds: string[];
  initialStreak: number;
  longestStreak: number;
  initialTotalXp: number;
  achievements: AchievementItem[];
}

export function QuestsClient({
  displayName,
  username,
  coarseCity,
  aqiScalePref,
  timezone,
  quests,
  initialCompletedIds,
  initialStreak,
  longestStreak,
  initialTotalXp,
  achievements,
}: QuestsClientProps) {
  const [completedIds, setCompletedIds] = useState(
    () => new Set(initialCompletedIds),
  );
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [streak, setStreak] = useState(initialStreak);
  const [totalXp, setTotalXp] = useState(initialTotalXp);
  const [badgeList, setBadgeList] = useState(achievements);
  const [banner, setBanner] = useState<string | null>(null);

  const coreQuests = quests.filter((q) => !q.is_bonus);
  const bonusQuests = quests.filter((q) => q.is_bonus);
  const completedCoreCount = coreQuests.filter((q) =>
    completedIds.has(q.id),
  ).length;
  const coreProgressPct =
    coreQuests.length > 0
      ? Math.round((completedCoreCount / coreQuests.length) * 100)
      : 0;

  async function handleComplete(questId: string) {
    if (completedIds.has(questId) || completingId) return;
    setCompletingId(questId);
    setBanner(null);

    const supabase = createClient();
    const localDate = getLocalDateInTimezone(timezone);
    const { data, error } = await supabase.rpc("complete_daily_quest", {
      p_quest_id: questId,
      p_local_date: localDate,
    });

    if (!error && data) {
      setCompletedIds((prev) => new Set(prev).add(questId));
      if (typeof data.total_xp === "number") setTotalXp(data.total_xp);
      if (typeof data.current_streak === "number") setStreak(data.current_streak);
      if (Array.isArray(data.unlocked_badges) && data.unlocked_badges.length > 0) {
        const unlockedSet = new Set(data.unlocked_badges as string[]);
        setBadgeList((prev) =>
          prev.map((a) =>
            unlockedSet.has(a.slug)
              ? { ...a, unlocked_at: new Date().toISOString() }
              : a,
          ),
        );
        const formatted = (data.unlocked_badges as string[]).map((slug) => {
          const match = badgeList.find((a) => a.slug === slug);
          return (
            match?.title ??
            slug
              .replace(/_/g, " ")
              .replace(/\b\w/g, (c) => c.toUpperCase())
          );
        });
        setBanner(`Badge unlocked: ${formatted.join(", ")}!`);
      }
    }
    setCompletingId(null);
  }

  return (
    <AppShell
      displayName={displayName}
      username={username}
      coarseCity={coarseCity}
      aqiScalePref={aqiScalePref}
      currentStreak={streak}
    >
      <div className="max-w-5xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif-display text-3xl font-semibold sm:text-4xl">
              Daily{" "}
              <span className="italic text-[var(--accent-lavender)]">
                Quests
              </span>
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Small clean-air wins verified on the backend. Zero fake XP.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-[#E8CEB7] bg-[#FAF4ED] px-4 py-2 text-xs shadow-2xs">
              <span className="text-[var(--text-secondary)]">Total XP: </span>
              <span className="tabular-nums font-bold text-[var(--accent-lavender)]">
                {totalXp} XP
              </span>
            </div>
            <div className="flex items-center gap-1.5 rounded-2xl border border-[#E8CEB7] bg-[#FAF4ED] px-4 py-2 text-xs shadow-2xs">
              <Flame className="h-4 w-4 text-[var(--accent-amber)]" />
              <span className="font-bold">
                {streak}d streak (best {Math.max(streak, longestStreak)}d)
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E8CEB7] bg-[#FAF4ED] p-4 shadow-[0_4px_20px_rgba(56,43,40,0.05)]">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-[var(--text-primary)]">
              Today&apos;s Core Progress
            </span>
            <span className="tabular-nums text-[var(--accent-lavender)]">
              {completedCoreCount}/{coreQuests.length} completed
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
            <div
              className="h-full rounded-full bg-[var(--accent-lavender)] transition-all"
              style={{ width: `${coreProgressPct}%` }}
            />
          </div>
        </div>

        {banner && (
          <div className="rounded-2xl bg-[var(--accent-sage)] px-4 py-3 text-sm font-semibold text-[#2E5A27]">
            🎉 {banner}
          </div>
        )}

        {/* Core Quests */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
            Core Daily Quests
          </h2>
          <div className="grid gap-3 md:grid-cols-3">
            {coreQuests.map((q) => {
              const done = completedIds.has(q.id);
              const busy = completingId === q.id;
              return (
                <div
                  key={q.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E8CEB7] bg-[#FAF4ED] p-5 shadow-[0_4px_20px_rgba(56,43,40,0.05)]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-[var(--bg-surface-muted)] px-2.5 py-0.5 text-[11px] font-medium capitalize text-[var(--text-primary)]">
                        {q.category}
                      </span>
                      <span className="text-xs font-bold text-[var(--accent-lavender)]">
                        +{q.xp_reward} XP
                      </span>
                    </div>
                    <h3 className="mt-3 text-sm font-semibold">{q.title}</h3>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {q.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={done || busy}
                    onClick={() => void handleComplete(q.id)}
                    className={`mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                      done
                        ? "bg-[var(--accent-sage)] text-[#2E5A27]"
                        : "bg-[var(--accent-lavender)] text-white hover:opacity-95"
                    }`}
                  >
                    {busy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : done ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Completed
                      </>
                    ) : (
                      "Mark Done"
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Optional Bonus Quests */}
        {bonusQuests.length > 0 && (
          <section className="space-y-3">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
              <Sparkles className="h-4 w-4 text-[var(--accent-amber)]" />
              Optional Bonus Quests
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              {bonusQuests.map((q) => {
                const done = completedIds.has(q.id);
                const busy = completingId === q.id;
                return (
                  <div
                    key={q.id}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-[#E8CEB7] bg-[#FAF4ED] p-4 shadow-[0_4px_20px_rgba(56,43,40,0.05)]"
                  >
                    <div>
                      <p className="text-sm font-semibold">{q.title}</p>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        {q.description}
                      </p>
                      <span className="mt-1 inline-block text-xs font-bold text-[var(--accent-lavender)]">
                        +{q.xp_reward} XP ·{" "}
                        <span className="text-[#4F6D46]">
                          {Number(q.co2_saved_kg).toFixed(2)} kg CO₂
                        </span>
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={done || busy}
                      onClick={() => void handleComplete(q.id)}
                      className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                        done
                          ? "bg-[var(--accent-sage)] text-[#2E5A27]"
                          : "bg-[var(--accent-lavender-soft)] text-[var(--accent-lavender)]"
                      }`}
                    >
                      {done ? "Done ✓" : busy ? "..." : "Claim"}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Achievements */}
        <section className="space-y-3">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
            <Trophy className="h-4 w-4 text-[var(--accent-amber)]" />
            Achievements
          </h2>
          <div className="grid gap-3 md:grid-cols-3">
            {badgeList.map((b) => {
              const unlocked = Boolean(b.unlocked_at);
              return (
                <div
                  key={b.id}
                  className={`rounded-2xl border p-4 ${
                    unlocked
                      ? "border-[var(--accent-lavender)] bg-[var(--accent-lavender-soft)]/60"
                      : "border-[#E8DACB] bg-[#FAF4ED]/65 opacity-70"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Award
                      className={`h-5 w-5 ${
                        unlocked
                          ? "text-[var(--accent-lavender)]"
                          : "text-[var(--text-secondary)]"
                      }`}
                    />
                    <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                      +{b.xp_bonus} XP
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold">{b.title}</p>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {b.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
