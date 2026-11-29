import { Leaf } from "lucide-react";
import { getAuthContext } from "@/lib/supabase/auth-context";
import {
  MONTHLY_BASELINE_CO2_KG,
  calculateFootprintReductionPct,
  getLocalDateInTimezone,
  getMonthStartDate,
} from "@/lib/impact/calculate";
import { AppShell } from "@/components/layout/AppShell";

export default async function ImpactPage() {
  const { supabase, user, profile } = await getAuthContext();
  const tz = profile.timezone;
  const monthStart = getMonthStartDate(getLocalDateInTimezone(tz));

  const [{ data: monthCompletions }, { data: streakRow }, { data: xpRows }] =
    await Promise.all([
      supabase
        .from("quest_completions")
        .select("co2_saved_kg, xp_awarded, local_date")
        .eq("user_id", user.id)
        .gte("local_date", monthStart),
      supabase
        .from("streaks")
        .select("current_streak")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase.from("xp_ledger").select("amount").eq("user_id", user.id),
    ]);

  const monthlyCo2 = (monthCompletions ?? []).reduce(
    (sum, r) => sum + Number(r.co2_saved_kg ?? 0),
    0,
  );
  const actionsCount = (monthCompletions ?? []).length;
  const totalXp = (xpRows ?? []).reduce((sum, r) => sum + (r.amount ?? 0), 0);
  const reductionPct = calculateFootprintReductionPct(monthlyCo2);

  return (
    <AppShell
      displayName={profile.display_name ?? profile.username}
      username={profile.username}
      coarseCity={profile.coarse_city}
      aqiScalePref={profile.aqi_scale_pref === "US_AQI" ? "US_AQI" : "NAQI"}
      currentStreak={streakRow?.current_streak ?? 0}
    >
      <div className="max-w-4xl space-y-6">
        <div>
          <h1 className="font-serif-display text-3xl font-semibold sm:text-4xl">
            My{" "}
            <span className="italic text-[var(--accent-lavender)]">Impact</span>
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Transparent, deterministic CO₂e estimates from your verified daily
            actions.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#E8CEB7] bg-[#FAF4ED] p-5 shadow-[0_4px_20px_rgba(56,43,40,0.05)]">
            <p className="text-xs text-[var(--text-secondary)]">
              CO₂ Avoided (Month)
            </p>
            <p className="mt-1 tabular-nums text-2xl font-bold text-[#4F6D46]">
              {monthlyCo2.toFixed(2)} kg
            </p>
          </div>
          <div className="rounded-2xl border border-[#E8CEB7] bg-[#FAF4ED] p-5 shadow-[0_4px_20px_rgba(56,43,40,0.05)]">
            <p className="text-xs text-[var(--text-secondary)]">
              Green Actions
            </p>
            <p className="mt-1 tabular-nums text-2xl font-bold text-[#4F6D46]">
              {actionsCount}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E8CEB7] bg-[#FAF4ED] p-5 shadow-[0_4px_20px_rgba(56,43,40,0.05)]">
            <p className="text-xs text-[var(--text-secondary)]">Total Eco XP</p>
            <p className="mt-1 tabular-nums text-2xl font-bold text-[var(--accent-lavender)]">
              {totalXp}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E8CEB7] bg-[#FAF4ED] p-5 shadow-[0_4px_20px_rgba(56,43,40,0.05)]">
            <p className="text-xs text-[var(--text-secondary)]">
              Lower Footprint
            </p>
            <p className="mt-1 tabular-nums text-2xl font-bold text-[var(--accent-lavender)]">
              {reductionPct}%
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#E8CEB7] bg-[#FAF4ED] p-6 pb-12 shadow-[0_4px_20px_rgba(56,43,40,0.05)]">
          <svg
            aria-hidden="true"
            viewBox="0 0 400 44"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-9 w-full text-[#382B28]/[0.07]"
            fill="currentColor"
          >
            <path d="M0 44V30h18v-8h12v8h16V18h10v12h14V24h16v6h14V14l8-8 8 8v16h18V22h14v8h16V10h8v20h18V20h20v10h14V16h12v14h18V24h14v6h16V12l10-6 10 6v18h18V22h14v8h16V18h12v12h20v14H0z" />
          </svg>
          <div className="relative z-10 flex items-center gap-2 text-sm font-semibold">
            <Leaf className="h-4 w-4 text-[var(--accent-leaf)]" />
            <span>Calculation Methodology</span>
          </div>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            <li>
              <strong className="text-[var(--text-primary)]">
                Cleaner Commute (1.70 kg CO₂e):
              </strong>{" "}
              Based on swapping a 10 km urban petrol car trip (~210 g/km) for
              Delhi Metro (~40 g/passenger-km).
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                Walk / Cycle Errand (0.63 kg CO₂e):
              </strong>{" "}
              Based on replacing a 3 km motor trip with zero-emission travel.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                Indoor Air &amp; Reusable Bottle (0.15 / 0.08 kg CO₂e):
              </strong>{" "}
              Conservative lifecycle savings for avoiding single-use plastics
              and peak-load energy waste.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                Lower Footprint %:
              </strong>{" "}
              Computed against a{" "}
              <span className="font-semibold text-[var(--text-primary)]">
                {MONTHLY_BASELINE_CO2_KG.toFixed(1)} kg CO₂e/month
              </span>{" "}
              baseline urban commute footprint, capped at 95%.
            </li>
          </ul>
        </div>
      </div>
    </AppShell>
  );
}
