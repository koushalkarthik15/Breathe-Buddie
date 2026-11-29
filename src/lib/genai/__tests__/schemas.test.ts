import { describe, expect, it } from "vitest";
import { getFallbackChatReply, getFallbackDailyPlan } from "../fallbacks";
import { ChatReplySchema, DailyPlanSchema } from "../schemas";

describe("GenAI schemas and deterministic fallbacks", () => {
  it("validates all deterministic fallback daily plans against DailyPlanSchema", () => {
    for (const band of [
      "Good",
      "Satisfactory",
      "Moderate",
      "Poor",
      "Very Poor",
      "Severe",
    ]) {
      const plan = getFallbackDailyPlan(band);
      const parsed = DailyPlanSchema.parse(plan);
      expect(parsed.actions).toHaveLength(4);
    }
  });

  it("validates deterministic fallback chat reply against ChatReplySchema", () => {
    const reply = getFallbackChatReply("Delhi", "Poor", 245);
    const parsed = ChatReplySchema.parse(reply);
    expect(parsed.disclaimer_needed).toBe(false);
    expect(parsed.suggested_actions.length).toBeLessThanOrEqual(2);
  });

  it("rejects DailyPlan with fewer than 4 actions", () => {
    expect(() =>
      DailyPlanSchema.parse({
        headline_tip: "Keep windows closed today.",
        actions: [],
      }),
    ).toThrow();
  });
});
