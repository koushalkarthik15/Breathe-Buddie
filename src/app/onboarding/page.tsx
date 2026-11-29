"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Leaf, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  OnboardingSchema,
  UsernameSchema,
  type LifestyleInput,
} from "@/lib/validators/profile";

const CITY_PRESETS = ["Delhi", "Gurugram", "Noida", "Mumbai", "Bengaluru"];

export default function OnboardingPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(
    null,
  );
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [coarseCity, setCoarseCity] = useState("Delhi");
  const [aqiScalePref, setAqiScalePref] = useState<"NAQI" | "US_AQI">("NAQI");
  const [commuteMode, setCommuteMode] =
    useState<LifestyleInput["commute_mode"]>("metro");
  const [workoutPref, setWorkoutPref] =
    useState<LifestyleInput["workout_pref"]>("mixed");
  const [householdType, setHouseholdType] =
    useState<LifestyleInput["household_type"]>("solo");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const clean = username.trim().toLowerCase();
    const parsed = UsernameSchema.safeParse(clean);
    if (!parsed.success) {
      setUsernameAvailable(null);
      return;
    }

    const timer = setTimeout(async () => {
      setCheckingUsername(true);
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc(
        "is_username_available",
        { p_username: parsed.data },
      );
      setUsernameAvailable(rpcError ? null : Boolean(data));
      setCheckingUsername(false);
    }, 350);

    return () => clearTimeout(timer);
  }, [username]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = OnboardingSchema.safeParse({
      username,
      display_name: displayName || username,
      coarse_city: coarseCity,
      aqi_scale_pref: aqiScalePref,
      lifestyle_json: {
        commute_mode: commuteMode,
        workout_pref: workoutPref,
        household_type: householdType,
      },
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check your inputs.");
      return;
    }

    if (usernameAvailable === false) {
      setError("That username is already taken. Try another one!");
      return;
    }

    setSaving(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      return;
    }

    const { error: updateError } = await supabase
      .from("profiles")
      .update({
        ...parsed.data,
        onboarding_completed: true,
      })
      .eq("id", user.id);

    if (updateError) {
      setError(
        updateError.code === "23505"
          ? "Username is already taken."
          : updateError.message,
      );
      setSaving(false);
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6 py-12">
      <div className="rounded-2xl border border-[#E5D8CA] bg-[var(--bg-card)] p-8 shadow-sm backdrop-blur-md">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--accent-lavender)]">
          <Leaf className="h-4 w-4" />
          <span>Quick Setup</span>
        </div>

        <h1 className="font-serif-display mt-3 text-3xl font-semibold tracking-tight">
          Personalize your{" "}
          <span className="italic text-[var(--accent-lavender)]">
            clean-air vibe.
          </span>
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          Claim your handle so friends can find you, and pick your city &amp;
          daily routine.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="username"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Username (for Friends &amp; Leaderboard)
            </label>
            <div className="relative mt-1">
              <input
                id="username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="aarav_delhi"
                className="w-full rounded-xl border border-[#DDD0C2] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-[var(--accent-lavender)]"
              />
              {checkingUsername && (
                <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-[var(--text-secondary)]" />
              )}
              {!checkingUsername && usernameAvailable === true && (
                <Check className="absolute right-3 top-3 h-4 w-4 text-emerald-600" />
              )}
            </div>
            {usernameAvailable === false && (
              <p className="mt-1 text-xs text-[var(--accent-terracotta)]">
                Username already taken.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="displayName"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Display Name
            </label>
            <input
              id="displayName"
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Aarav"
              className="mt-1 w-full rounded-xl border border-[#DDD0C2] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent-lavender)]"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="city"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Home City
              </label>
              <input
                id="city"
                list="city-presets"
                value={coarseCity}
                onChange={(e) => setCoarseCity(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DDD0C2] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent-lavender)]"
              />
              <datalist id="city-presets">
                {CITY_PRESETS.map((city) => (
                  <option key={city} value={city} />
                ))}
              </datalist>
            </div>

            <div>
              <span className="block text-xs font-medium text-[var(--text-secondary)]">
                Default AQI Scale
              </span>
              <div className="mt-1 grid grid-cols-2 gap-2">
                {(["NAQI", "US_AQI"] as const).map((scale) => (
                  <button
                    key={scale}
                    type="button"
                    onClick={() => setAqiScalePref(scale)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      aqiScalePref === scale
                        ? "border-[var(--accent-lavender)] bg-[var(--accent-lavender-soft)] text-[var(--accent-lavender)]"
                        : "border-[#DDD0C2] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {scale === "NAQI" ? "India NAQI" : "US AQI"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="commute"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Commute
              </label>
              <select
                id="commute"
                value={commuteMode}
                onChange={(e) =>
                  setCommuteMode(
                    e.target.value as LifestyleInput["commute_mode"],
                  )
                }
                className="mt-1 w-full rounded-xl border border-[#DDD0C2] bg-[var(--bg-surface-muted)] px-2.5 py-2 text-xs outline-none focus:border-[var(--accent-lavender)]"
              >
                <option value="metro">Metro / Transit</option>
                <option value="car">Car</option>
                <option value="two_wheeler">Two-Wheeler</option>
                <option value="walk_cycle">Walk / Cycle</option>
                <option value="wfh">Work from Home</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="workout"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Workouts
              </label>
              <select
                id="workout"
                value={workoutPref}
                onChange={(e) =>
                  setWorkoutPref(
                    e.target.value as LifestyleInput["workout_pref"],
                  )
                }
                className="mt-1 w-full rounded-xl border border-[#DDD0C2] bg-[var(--bg-surface-muted)] px-2.5 py-2 text-xs outline-none focus:border-[var(--accent-lavender)]"
              >
                <option value="mixed">Mixed</option>
                <option value="indoor">Indoor</option>
                <option value="outdoor">Outdoor</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="household"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Household
              </label>
              <select
                id="household"
                value={householdType}
                onChange={(e) =>
                  setHouseholdType(
                    e.target.value as LifestyleInput["household_type"],
                  )
                }
                className="mt-1 w-full rounded-xl border border-[#DDD0C2] bg-[var(--bg-surface-muted)] px-2.5 py-2 text-xs outline-none focus:border-[var(--accent-lavender)]"
              >
                <option value="solo">Solo / Flatmates</option>
                <option value="family">Family</option>
                <option value="kids_elderly">Kids / Elderly</option>
              </select>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-[#FCECE9] px-3.5 py-2.5 text-xs font-medium text-[var(--accent-terracotta)]"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-[var(--accent-lavender)] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-95 disabled:opacity-60"
          >
            {saving ? "Saving your setup..." : "Enter Breathe Buddie"}
          </button>
        </form>
      </div>
    </main>
  );
}
