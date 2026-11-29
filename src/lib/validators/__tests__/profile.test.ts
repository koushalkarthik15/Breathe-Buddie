import { describe, expect, it } from "vitest";
import {
  AuthCredentialsSchema,
  OnboardingSchema,
  UsernameSchema,
} from "../profile";

describe("Profile & Auth validators", () => {
  it("normalizes and accepts valid usernames", () => {
    expect(UsernameSchema.parse("  Aarav_Delhi01 ")).toBe("aarav_delhi01");
  });

  it("rejects usernames with spaces, hyphens, or too short", () => {
    expect(() => UsernameSchema.parse("ab")).toThrow();
    expect(() => UsernameSchema.parse("bad-name")).toThrow();
    expect(() => UsernameSchema.parse("user name")).toThrow();
  });

  it("validates onboarding payload with defaults", () => {
    const parsed = OnboardingSchema.parse({
      username: "riya_runs",
      display_name: "Riya",
      lifestyle_json: {
        commute_mode: "metro",
        workout_pref: "indoor",
        household_type: "solo",
      },
    });

    expect(parsed.coarse_city).toBe("Delhi");
    expect(parsed.aqi_scale_pref).toBe("NAQI");
  });

  it("rejects short passwords in auth credentials", () => {
    expect(() =>
      AuthCredentialsSchema.parse({
        email: "user@example.com",
        password: "123",
      }),
    ).toThrow();
  });
});
