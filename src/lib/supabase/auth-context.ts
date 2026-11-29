import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { LifestyleInput } from "@/lib/validators/profile";

export interface AuthProfile {
  username: string;
  display_name: string | null;
  coarse_city: string;
  aqi_scale_pref: "NAQI" | "US_AQI";
  timezone: string;
  leaderboard_opt_in: boolean;
  lifestyle_json: LifestyleInput;
}

const DEFAULT_LIFESTYLE: LifestyleInput = {
  commute_mode: "metro",
  workout_pref: "mixed",
  household_type: "solo",
};

export const getAuthContext = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "username, display_name, coarse_city, aqi_scale_pref, timezone, leaderboard_opt_in, lifestyle_json",
    )
    .eq("id", user.id)
    .single();

  if (!profile?.username) {
    redirect("/onboarding");
  }

  const lifestyle =
    profile.lifestyle_json && typeof profile.lifestyle_json === "object"
      ? {
          ...DEFAULT_LIFESTYLE,
          ...(profile.lifestyle_json as Partial<LifestyleInput>),
        }
      : DEFAULT_LIFESTYLE;

  return {
    supabase,
    user,
    profile: {
      username: profile.username,
      display_name: profile.display_name,
      coarse_city: profile.coarse_city ?? "Delhi",
      aqi_scale_pref:
        profile.aqi_scale_pref === "US_AQI" ? "US_AQI" : "NAQI",
      timezone: profile.timezone ?? "Asia/Kolkata",
      leaderboard_opt_in: Boolean(profile.leaderboard_opt_in),
      lifestyle_json: lifestyle,
    } satisfies AuthProfile,
  };
});
