export const MONTHLY_BASELINE_CO2_KG = 18.0;

export function calculateFootprintReductionPct(
  monthlyCo2Kg: number,
  baselineKg = MONTHLY_BASELINE_CO2_KG,
): number {
  if (!Number.isFinite(monthlyCo2Kg) || monthlyCo2Kg <= 0 || baselineKg <= 0) {
    return 0;
  }
  return Math.min(95, Math.round((monthlyCo2Kg / baselineKg) * 100));
}

export function getLocalDateInTimezone(timezone = "Asia/Kolkata"): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());

    const y = parts.find((p) => p.type === "year")?.value ?? "2026";
    const m = parts.find((p) => p.type === "month")?.value ?? "01";
    const d = parts.find((p) => p.type === "day")?.value ?? "01";
    return `${y}-${m}-${d}`;
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function getMonthStartDate(localDate: string): string {
  return `${localDate.slice(0, 7)}-01`;
}

export function getHoursLeftLabel(timezone = "Asia/Kolkata"): string {
  try {
    const now = new Date();
    const hourStr = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hour: "numeric",
      hour12: false,
    }).format(now);
    const hour = Number(hourStr) % 24;
    const left = Math.max(1, 24 - hour);
    return `${left}h left`;
  } catch {
    return "12h left";
  }
}
