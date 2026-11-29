import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { getFallbackPlan } from "./index.ts";

Deno.test("getFallbackPlan returns 4 actions for Poor AQI band", () => {
  const plan = getFallbackPlan("Poor");
  assertEquals(plan.actions.length, 4);
  assertEquals(plan.actions[0].icon_key, "window");
});
