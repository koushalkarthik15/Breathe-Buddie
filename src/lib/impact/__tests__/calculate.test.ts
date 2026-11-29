import { describe, expect, it } from "vitest";
import {
  calculateFootprintReductionPct,
  getHoursLeftLabel,
  getLocalDateInTimezone,
  getMonthStartDate,
} from "../calculate";

describe("Deterministic CO2e impact calculations", () => {
  it("computes 18% reduction for 3.2 kg CO2 saved against 18 kg baseline", () => {
    expect(calculateFootprintReductionPct(3.2)).toBe(18);
  });

  it("clamps footprint reduction at 95% and handles zero/negative safely", () => {
    expect(calculateFootprintReductionPct(0)).toBe(0);
    expect(calculateFootprintReductionPct(-2)).toBe(0);
    expect(calculateFootprintReductionPct(25)).toBe(95);
  });

  it("formats local date and month start cleanly", () => {
    const d = getLocalDateInTimezone("Asia/Kolkata");
    expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(getMonthStartDate("2026-11-27")).toBe("2026-11-01");
    expect(getHoursLeftLabel("Asia/Kolkata")).toMatch(/^\d+h left$/);
  });
});
