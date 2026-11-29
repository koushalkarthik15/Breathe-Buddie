import { describe, expect, it } from "vitest";
import { z } from "zod";

describe("Milestone 0 smoke check", () => {
  it("validates basic environment assumptions with zod", () => {
    const AppSchema = z.object({
      name: z.literal("BreatheBuddie"),
      defaultCity: z.literal("Delhi"),
    });

    const parsed = AppSchema.parse({
      name: "BreatheBuddie",
      defaultCity: "Delhi",
    });

    expect(parsed.defaultCity).toBe("Delhi");
  });
});
