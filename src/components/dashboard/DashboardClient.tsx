"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { type AqiScale } from "@/lib/aqi/normalize";
import { getFallbackDailyPlan } from "@/lib/genai/fallbacks";
import type { DailyPlan } from "@/lib/genai/schemas";
import {
  calculateFootprintReductionPct,
  getHoursLeftLabel,
  getLocalDateInTimezone,
} from "@/lib/impact/calculate";
import {
  assignLeaderboardRanks,
  getCurrentWeekStart,
  type LeaderboardEntry,
  type RankedLeaderboardEntry,
} from "@/lib/social/leaderboard";
import { AppShell } from "@/components/layout/AppShell";
import {
  AqiGaugeCard,
  type AqiData,
} from "@/components/dashboard/AqiGaugeCard";
import { DailyInsightBanner } from "@/components/dashboard/DailyInsightBanner";
import { PersonalizedPlanCard } from "@/components/dashboard/PersonalizedPlanCard";
import { AskBuddieWidget } from "@/components/dashboard/AskBuddieWidget";
import {
  DailyQuestsCard,
  type QuestItem,
} from "@/components/dashboard/DailyQuestsCard";
import { MyImpactCard } from "@/components/dashboard/MyImpactCard";
import {
  FriendsLeaderboardCard,
  type LeaderboardScope,
} from "@/components/dashboard/FriendsLeaderboardCard";

function getFriendlyAqiError(err: { message?: string; status?: number }): string {
  const msg = (err.message ?? "").toLowerCase();
  if (err.status === 401 || msg.includes("unauthorized") || msg.includes("401")) {
    return "Your session expired. Please sign in again.";
  }
  return "Live air-quality stations are temporarily busy. Tap Retry or pick another city.";
}

interface DashboardClientProps {
  userId: string;
  displayName: string;
  username: string;
  initialCity: string;
  initialScale: AqiScale;
  timezone?: string;
  initialAqi?: AqiData | null;
  initialPlan?: DailyPlan | null;
  initialQuests?: QuestItem[];
  initialCompletedQuestIds?: string[];
  initialStreak?: number;
  initialTotalXp?: number;
  initialMonthlyCo2?: number;
  initialGreenActions?: number;
  initialPendingRequests?: number;
  initialLbEntries?: RankedLeaderboardEntry[];
}

export function DashboardClient({
  userId,
  displayName,
  username,
  initialCity,
  initialScale,
  timezone = "Asia/Kolkata",
  initialAqi = null,
  initialPlan = null,
  initialQuests = [],
  initialCompletedQuestIds = [],
  initialStreak = 0,
  initialTotalXp = 0,
  initialMonthlyCo2 = 0,
  initialGreenActions = 0,
  initialPendingRequests = 0,
  initialLbEntries = [],
}: DashboardClientProps) {
  const [city, setCity] = useState(initialCity);
  const [scale, setScale] = useState<AqiScale>(initialScale);
  const [aqiData, setAqiData] = useState<AqiData | null>(initialAqi);
  const [aqiLoading, setAqiLoading] = useState(!initialAqi);
  const [aqiError, setAqiError] = useState<string | null>(null);

  const [plan, setPlan] = useState<DailyPlan | null>(initialPlan);
  const [planLoading, setPlanLoading] = useState(!initialPlan);

  const [quests] = useState<QuestItem[]>(initialQuests);
  const [completedQuestIds, setCompletedQuestIds] = useState<Set<string>>(
    () => new Set(initialCompletedQuestIds),
  );
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [currentStreak, setCurrentStreak] = useState(initialStreak);
  const [totalXp, setTotalXp] = useState(initialTotalXp);
  const [monthlyCo2, setMonthlyCo2] = useState(initialMonthlyCo2);
  const [greenActions, setGreenActions] = useState(initialGreenActions);

  const [lbScope, setLbScope] = useState<LeaderboardScope>("friends");
  const [lbEntries, setLbEntries] =
    useState<RankedLeaderboardEntry[]>(initialLbEntries);
  const [lbLoading, setLbLoading] = useState(false);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(
    initialPendingRequests,
  );
  const [unlockedToast, setUnlockedToast] = useState<string | null>(null);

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

  const loadPendingRequests = useCallback(async () => {
    const supabase = createClient();
    const { count } = await supabase
      .from("friendships")
      .select("id", { count: "exact", head: true })
      .eq("addressee_id", userId)
      .eq("status", "pending");
    setPendingRequestsCount(count ?? 0);
  }, [userId]);

  const loadPlan = useCallback(
    async (targetCity: string, targetScale: AqiScale, band: string) => {
      setPlanLoading(true);
      const supabase = createClient();
      const { data, error } = await supabase.functions.invoke(
        "genai-companion",
        {
          body: {
            mode: "daily_plan",
            coarse_city: targetCity,
            scale: targetScale,
          },
        },
      );

      if (error || !data?.actions) {
        setPlan(getFallbackDailyPlan(band));
      } else {
        setPlan(data as DailyPlan);
      }
      setPlanLoading(false);
    },
    [],
  );

  const loadAqi = useCallback(
    async (
      params: { city?: string; lat?: number; lon?: number },
      activeScale: AqiScale,
    ) => {
      setAqiLoading(true);
      setAqiError(null);
      const supabase = createClient();

      const { data, error: fnError } = await supabase.functions.invoke(
        "aqi-fetch",
        { body: params },
      );

      if (fnError) {
        setAqiError(getFriendlyAqiError(fnError as { message?: string; status?: number }));
        setAqiLoading(false);
        setPlan(getFallbackDailyPlan("Poor"));
        setPlanLoading(false);
        return;
      }

      const resolved = data as AqiData;
      setAqiData(resolved);
      const resolvedCity = resolved.coarse_city || params.city || initialCity;
      setCity(resolvedCity);

      if (resolved.coarse_city && resolved.coarse_city !== initialCity) {
        await supabase
          .from("profiles")
          .update({ coarse_city: resolved.coarse_city })
          .eq("id", userId);
      }
      setAqiLoading(false);

      const band =
        activeScale === "US_AQI" ? resolved.us_band : resolved.naqi_band;
      void loadPlan(resolvedCity, activeScale, band);
    },
    [initialCity, loadPlan, userId],
  );

  useEffect(() => {
    let cancelled = false;

    if (!initialAqi) {
      void loadAqi({ city: initialCity }, initialScale);
    } else if (!initialPlan) {
      const band =
        initialScale === "US_AQI" ? initialAqi.us_band : initialAqi.naqi_band;
      void loadPlan(initialCity, initialScale, band);
    }

    const alreadyPrompted =
      typeof window !== "undefined" &&
      window.localStorage.getItem("bb_geo_prompted") === "1";

    if (
      typeof navigator !== "undefined" &&
      navigator.geolocation &&
      !alreadyPrompted
    ) {
      window.localStorage.setItem("bb_geo_prompted", "1");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (!cancelled) {
            void loadAqi(
              { lat: pos.coords.latitude, lon: pos.coords.longitude },
              initialScale,
            );
          }
        },
        () => {
          // Keep initialCity AQI without blocking
        },
        { timeout: 6000 },
      );
    }

    return () => {
      cancelled = true;
    };
  }, [initialAqi, initialCity, initialPlan, initialScale, loadAqi, loadPlan]);

  useEffect(() => {
    if (lbScope === "friends" && initialLbEntries.length > 0) return;
    void loadLeaderboard(lbScope);
  }, [initialLbEntries.length, lbScope, loadLeaderboard]);

  // Realtime subscription for incoming friend requests & squad updates
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`dashboard-social-${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "friendships" },
        () => {
          void loadPendingRequests();
          void loadLeaderboard(lbScope);
        },
      )
      .subscribe();

    const handlePageHide = () => {
      void supabase.removeChannel(channel);
    };
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      void supabase.removeChannel(channel);
    };
  }, [lbScope, loadLeaderboard, loadPendingRequests, userId]);

  async function handleCompleteQuest(questId: string) {
    if (completedQuestIds.has(questId) || completingId) return;
    setCompletingId(questId);

    const supabase = createClient();
    const localDate = getLocalDateInTimezone(timezone);
    const { data, error } = await supabase.rpc("complete_daily_quest", {
      p_quest_id: questId,
      p_local_date: localDate,
    });

    if (!error && data) {
      setCompletedQuestIds((prev) => new Set(prev).add(questId));
      if (typeof data.total_xp === "number") setTotalXp(data.total_xp);
      if (typeof data.current_streak === "number") {
        setCurrentStreak(data.current_streak);
      }
      if (data.awarded) {
        const quest = quests.find((q) => q.id === questId);
        setGreenActions((prev) => prev + 1);
        setMonthlyCo2((prev) => prev + Number(quest?.co2_saved_kg ?? 0));
        void loadLeaderboard(lbScope);
      }
      if (
        Array.isArray(data.unlocked_badges) &&
        data.unlocked_badges.length > 0
      ) {
        const labels = (data.unlocked_badges as string[]).map((slug) =>
          slug.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
        );
        setUnlockedToast(`Badge unlocked: ${labels.join(", ")}!`);
      }
    }
    setCompletingId(null);
  }

  async function handleToggleScale(next: AqiScale) {
    setScale(next);
    const supabase = createClient();
    await supabase
      .from("profiles")
      .update({ aqi_scale_pref: next })
      .eq("id", userId);
  }

  async function handleSelectCity(nextCity: string) {
    setCity(nextCity);
    const supabase = createClient();
    await supabase
      .from("profiles")
      .update({ coarse_city: nextCity })
      .eq("id", userId);
    void loadAqi({ city: nextCity }, scale);
  }

  function handleUseLocation(lat: number, lon: number) {
    void loadAqi({ lat, lon }, scale);
  }

  const activeBand =
    scale === "US_AQI" ? aqiData?.us_band : aqiData?.naqi_band;

  return (
    <AppShell
      displayName={displayName}
      username={username}
      coarseCity={city}
      aqiScalePref={scale}
      currentStreak={currentStreak}
      pendingRequestsCount={pendingRequestsCount}
      weatherTempC={aqiData?.weather_json?.temp_c ?? null}
      onSelectCity={handleSelectCity}
      onUseLocation={handleUseLocation}
    >
      <section className="space-y-5">
        {unlockedToast && (
          <div
            role="status"
            className="flex items-center justify-between rounded-2xl border border-[#C6DFB8] bg-[var(--accent-sage)] px-4 py-2.5 text-xs font-semibold text-[#2E5A27]"
          >
            <span>🎉 {unlockedToast}</span>
            <button
              type="button"
              onClick={() => setUnlockedToast(null)}
              className="ml-3 text-[11px] underline"
            >
              Dismiss
            </button>
          </div>
        )}
        <div className="pt-1">
          <h1 className="font-serif-display text-4xl font-semibold leading-[1.08] tracking-tight text-[#382B28] sm:text-[52px]">
            Your city is cooking.
            <br />
            <span className="relative inline-block italic text-[#70499A]">
              Let&apos;s not get cooked.
              <svg
                aria-hidden="true"
                viewBox="0 0 220 12"
                className="absolute -bottom-1.5 right-0 h-2.5 w-36 text-[#70499A]/75"
                fill="none"
              >
                <path
                  d="M2 8 Q 110 1 218 6"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>
        </div>

        {/* Top + Middle Bento Grid */}
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="grid items-center gap-4 md:grid-cols-12">
              <div className="md:col-span-6">
                <AqiGaugeCard
                  data={aqiData}
                  scale={scale}
                  onToggleScale={handleToggleScale}
                  loading={aqiLoading}
                  error={aqiError}
                  onRetry={() => void loadAqi({ city }, scale)}
                />
              </div>
              <div className="md:col-span-6">
                <DailyInsightBanner
                  headlineTip={plan?.headline_tip ?? null}
                  loading={planLoading}
                />
              </div>
            </div>

            <PersonalizedPlanCard plan={plan} loading={planLoading} />
          </div>

          <div className="lg:col-span-4">
            <FriendsLeaderboardCard
              entries={lbEntries}
              scope={lbScope}
              onChangeScope={setLbScope}
              loading={lbLoading}
            />
          </div>
        </div>

        {/* Bottom 3-Column Bento Row */}
        <div className="grid gap-4 md:grid-cols-3">
          <DailyQuestsCard
            quests={quests}
            completedQuestIds={completedQuestIds}
            completingId={completingId}
            hoursLeftLabel={getHoursLeftLabel(timezone)}
            onCompleteQuest={(id) => void handleCompleteQuest(id)}
          />

          <AskBuddieWidget
            coarseCity={city}
            scale={scale}
            aqiBand={activeBand}
          />

          <MyImpactCard
            monthlyCo2Kg={monthlyCo2}
            greenActionsCount={greenActions}
            totalXp={totalXp}
            footprintReductionPct={calculateFootprintReductionPct(monthlyCo2)}
            coarseCity={city}
          />
        </div>
      </section>
    </AppShell>
  );
}
