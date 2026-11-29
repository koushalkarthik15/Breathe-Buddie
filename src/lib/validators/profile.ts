import { z } from "zod";

export const UsernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9_]{3,20}$/,
    "Use 3–20 lowercase letters, numbers, or underscores.",
  );

export const AuthCredentialsSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters long.")
    .max(72, "Password is too long."),
});

export const LifestyleSchema = z.object({
  commute_mode: z.enum(["metro", "car", "two_wheeler", "walk_cycle", "wfh"]),
  workout_pref: z.enum(["outdoor", "indoor", "mixed"]),
  household_type: z.enum(["solo", "family", "kids_elderly"]),
});

export const OnboardingSchema = z.object({
  username: UsernameSchema,
  display_name: z
    .string()
    .trim()
    .min(1, "Display name is required.")
    .max(40, "Display name must be 40 characters or fewer."),
  coarse_city: z
    .string()
    .trim()
    .min(2, "Select or enter your city.")
    .max(60, "City name is too long.")
    .default("Delhi"),
  aqi_scale_pref: z.enum(["NAQI", "US_AQI"]).default("NAQI"),
  lifestyle_json: LifestyleSchema,
});

export const ProfileSettingsSchema = z.object({
  display_name: z
    .string()
    .trim()
    .min(1, "Display name is required.")
    .max(40, "Display name must be 40 characters or fewer."),
  coarse_city: z
    .string()
    .trim()
    .min(2, "Select or enter your city.")
    .max(60, "City name is too long."),
  aqi_scale_pref: z.enum(["NAQI", "US_AQI"]),
  leaderboard_opt_in: z.boolean(),
  lifestyle_json: LifestyleSchema,
});

export type OnboardingInput = z.infer<typeof OnboardingSchema>;
export type LifestyleInput = z.infer<typeof LifestyleSchema>;
export type ProfileSettingsInput = z.infer<typeof ProfileSettingsSchema>;
