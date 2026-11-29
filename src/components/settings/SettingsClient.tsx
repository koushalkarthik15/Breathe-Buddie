"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, Settings, Shield, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { AqiScale } from "@/lib/aqi/normalize";
import {
  ProfileSettingsSchema,
  type LifestyleInput,
} from "@/lib/validators/profile";
import { AppShell } from "@/components/layout/AppShell";

const CITY_PRESETS = ["Delhi", "Gurugram", "Noida", "Mumbai", "Bengaluru"];

interface SettingsClientProps {
  userId: string;
  username: string;
  initialDisplayName: string;
  initialCity: string;
  initialScale: AqiScale;
  initialOptIn: boolean;
  initialLifestyle: LifestyleInput;
  currentStreak: number;
}

export function SettingsClient({
  userId,
  username,
  initialDisplayName,
  initialCity,
  initialScale,
  initialOptIn,
  initialLifestyle,
  currentStreak,
}: SettingsClientProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [coarseCity, setCoarseCity] = useState(initialCity);
  const [scale, setScale] = useState<AqiScale>(initialScale);
  const [optIn, setOptIn] = useState(initialOptIn);
  const [lifestyle, setLifestyle] = useState<LifestyleInput>(initialLifestyle);

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaveMessage(null);
    setSaveError(null);

    const parsed = ProfileSettingsSchema.safeParse({
      display_name: displayName,
      coarse_city: coarseCity,
      aqi_scale_pref: scale,
      leaderboard_opt_in: optIn,
      lifestyle_json: lifestyle,
    });

    if (!parsed.success) {
      setSaveError(parsed.error.issues[0]?.message ?? "Invalid settings.");
      return;
    }

    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update(parsed.data)
      .eq("id", userId);

    setSaving(false);
    if (error) {
      setSaveError(error.message);
      return;
    }

    setSaveMessage("Settings saved.");
    router.refresh();
  }

  async function handleDeleteAccount(e: React.FormEvent) {
    e.preventDefault();
    setDeleteError(null);

    if (confirmText.trim() !== "DELETE") {
      setDeleteError('Type "DELETE" exactly to confirm account deletion.');
      return;
    }

    setDeleting(true);
    const supabase = createClient();
    const { error } = await supabase.functions.invoke("delete-account", {
      body: { confirm: "DELETE" },
    });

    if (error) {
      setDeleteError(error.message || "Could not delete account right now.");
      setDeleting(false);
      return;
    }

    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <AppShell
      displayName={displayName || username}
      username={username}
      coarseCity={coarseCity}
      aqiScalePref={scale}
      currentStreak={currentStreak}
    >
      <div className="mx-auto max-w-2xl space-y-6 py-2">
        <div className="rounded-2xl border border-[#E8DACB] bg-[var(--bg-card)] p-6 shadow-xs backdrop-blur-md">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--accent-lavender)]">
            <Settings className="h-4 w-4" />
            <span>Account &amp; Preferences</span>
          </div>
          <h1 className="font-serif-display mt-2 text-2xl font-semibold">
            Your BreatheBuddie Setup
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Signed in as <span className="font-semibold">@{username}</span>.
            Only coarse city labels are stored—never raw GPS coordinates.
          </p>

          <form onSubmit={handleSave} className="mt-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="settings-display-name"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Display Name
                </label>
                <input
                  id="settings-display-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DDD0C2] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent-lavender)]"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-city"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Home City
                </label>
                <input
                  id="settings-city"
                  list="settings-city-presets"
                  value={coarseCity}
                  onChange={(e) => setCoarseCity(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DDD0C2] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent-lavender)]"
                />
                <datalist id="settings-city-presets">
                  {CITY_PRESETS.map((city) => (
                    <option key={city} value={city} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <span className="block text-xs font-medium text-[var(--text-secondary)]">
                  Preferred AQI Scale
                </span>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {(["NAQI", "US_AQI"] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setScale(opt)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        scale === opt
                          ? "border-[var(--accent-lavender)] bg-[var(--accent-lavender-soft)] text-[var(--accent-lavender)]"
                          : "border-[#DDD0C2] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {opt === "NAQI" ? "India NAQI" : "US AQI"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-end">
                <label className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[#DDD0C2] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-xs font-medium">
                  <span>Show on Global Leaderboard</span>
                  <input
                    type="checkbox"
                    checked={optIn}
                    onChange={(e) => setOptIn(e.target.checked)}
                    className="h-4 w-4 accent-[var(--accent-lavender)]"
                  />
                </label>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="settings-commute"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Commute
                </label>
                <select
                  id="settings-commute"
                  value={lifestyle.commute_mode}
                  onChange={(e) =>
                    setLifestyle((prev) => ({
                      ...prev,
                      commute_mode: e.target
                        .value as LifestyleInput["commute_mode"],
                    }))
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
                  htmlFor="settings-workout"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Workouts
                </label>
                <select
                  id="settings-workout"
                  value={lifestyle.workout_pref}
                  onChange={(e) =>
                    setLifestyle((prev) => ({
                      ...prev,
                      workout_pref: e.target
                        .value as LifestyleInput["workout_pref"],
                    }))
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
                  htmlFor="settings-household"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Household
                </label>
                <select
                  id="settings-household"
                  value={lifestyle.household_type}
                  onChange={(e) =>
                    setLifestyle((prev) => ({
                      ...prev,
                      household_type: e.target
                        .value as LifestyleInput["household_type"],
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#DDD0C2] bg-[var(--bg-surface-muted)] px-2.5 py-2 text-xs outline-none focus:border-[var(--accent-lavender)]"
                >
                  <option value="solo">Solo / Flatmates</option>
                  <option value="family">Family</option>
                  <option value="kids_elderly">Kids / Elderly</option>
                </select>
              </div>
            </div>

            {saveError && (
              <p
                role="alert"
                className="rounded-xl bg-[#FCECE9] px-3.5 py-2.5 text-xs font-medium text-[var(--accent-terracotta)]"
              >
                {saveError}
              </p>
            )}

            {saveMessage && (
              <p className="flex items-center gap-1.5 rounded-xl bg-[var(--accent-sage)] px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)]">
                <Check className="h-3.5 w-3.5" />
                {saveMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[var(--accent-lavender)] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-95 disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Preferences"}
            </button>
          </form>
        </div>

        <div className="rounded-2xl border border-[#E8DACB] bg-[var(--bg-card)] p-5 shadow-xs backdrop-blur-md">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
            <Shield className="h-4 w-4 text-[var(--accent-lavender)]" />
            <span>Legal &amp; Privacy</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium text-[var(--accent-lavender)]">
            <Link href="/privacy" className="hover:underline">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:underline">
              Terms of Service
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E8B8AF] bg-[#FDF5F3] p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--accent-terracotta)]">
            <AlertTriangle className="h-4 w-4" />
            <span>Danger Zone</span>
          </div>
          <h2 className="mt-2 text-base font-semibold text-[var(--text-primary)]">
            Delete Account &amp; Data
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Permanently deletes your profile, quests, XP, streaks, friendships,
            and chat history. This action cannot be undone.
          </p>

          <form onSubmit={handleDeleteAccount} className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="delete-confirm"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Type <span className="font-bold">DELETE</span> to confirm
              </label>
              <input
                id="delete-confirm"
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="DELETE"
                className="mt-1 w-full max-w-xs rounded-xl border border-[#E2B5AC] bg-white px-3.5 py-2 text-sm outline-none focus:border-[var(--accent-terracotta)]"
              />
            </div>

            {deleteError && (
              <p
                role="alert"
                className="rounded-xl bg-[#FCECE9] px-3.5 py-2 text-xs font-medium text-[var(--accent-terracotta)]"
              >
                {deleteError}
              </p>
            )}

            <button
              type="submit"
              disabled={deleting}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-terracotta)] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-95 disabled:opacity-60"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {deleting ? "Deleting account..." : "Permanently Delete Account"}
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
