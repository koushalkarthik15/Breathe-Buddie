import type { ChatReply, DailyPlan } from "./schemas";

const FALLBACK_PLANS: Record<string, DailyPlan> = {
  clean: {
    headline_tip:
      "Air looks decent today! Solid window to air out your room and get some steps in.",
    actions: [
      {
        id: "vent",
        title: "Cross-ventilate room",
        icon_key: "window",
        detail: "Open windows for 20 mins this morning for fresh indoor airflow.",
      },
      {
        id: "walk",
        title: "Take an outdoor walk",
        icon_key: "workout",
        detail: "Great conditions for a brisk 30-min walk or light outdoor run.",
      },
      {
        id: "metro",
        title: "Keep commute green",
        icon_key: "metro",
        detail: "Stick to metro or walking to keep your weekly CO2 footprint low.",
      },
      {
        id: "water",
        title: "Stay hydrated",
        icon_key: "water",
        detail: "Keep a reusable bottle handy through your workday.",
      },
    ],
  },
  moderate: {
    headline_tip:
      "Halka haze hai bahar—keep intense sprints indoors and take the metro if you can.",
    actions: [
      {
        id: "window",
        title: "Limit peak-hour airing",
        icon_key: "window",
        detail: "Ventilate briefly mid-afternoon when traffic haze dips.",
      },
      {
        id: "workout",
        title: "Mix indoor & light outdoor",
        icon_key: "workout",
        detail: "Swap heavy outdoor cardio for indoor strength or yoga.",
      },
      {
        id: "metro",
        title: "Prefer metro over car",
        icon_key: "metro",
        detail: "Skip traffic jams and cut personal tailpipe emissions today.",
      },
      {
        id: "plant",
        title: "Mist indoor plants",
        icon_key: "plant",
        detail: "Wipe dust off snake/areca leaves so your space feels fresher.",
      },
    ],
  },
  poor: {
    headline_tip:
      "Keep windows closed, try indoor workouts and avoid unnecessary travel.",
    actions: [
      {
        id: "window",
        title: "Keep windows closed today",
        icon_key: "window",
        detail: "Seal drafts during morning and evening smog spikes.",
      },
      {
        id: "workout",
        title: "Try an indoor workout",
        icon_key: "workout",
        detail: "Do bodyweight, mobility, or treadmill sessions indoors today.",
      },
      {
        id: "metro",
        title: "Prefer metro over car",
        icon_key: "metro",
        detail: "Enclosed metro rides reduce road-dust exposure and CO2.",
      },
      {
        id: "plant",
        title: "Add indoor plants",
        icon_key: "plant",
        detail: "Keep a damp cloth wipe-down routine and greenery indoors.",
      },
    ],
  },
  severe: {
    headline_tip:
      "City is seriously cooking today—stay indoors, mask up outside, and run purifiers.",
    actions: [
      {
        id: "mask",
        title: "Wear an N95 outdoors",
        icon_key: "mask",
        detail: "A snug N95/KN95 blocks fine PM2.5 during essential errands.",
      },
      {
        id: "window",
        title: "Seal windows & doors",
        icon_key: "window",
        detail: "Keep indoor air recirculating and avoid incense or smoke.",
      },
      {
        id: "workout",
        title: "Skip outdoor cardio",
        icon_key: "workout",
        detail: "Rest or stick to gentle indoor stretching—lungs will thank you.",
      },
      {
        id: "water",
        title: "Warm water & steam",
        icon_key: "water",
        detail: "Stay hydrated to soothe throat irritation from heavy smog.",
      },
    ],
  },
};

export function getFallbackDailyPlan(band: string): DailyPlan {
  const b = band.toLowerCase();
  if (b === "good" || b === "satisfactory") return FALLBACK_PLANS.clean;
  if (b === "moderate" || b === "sensitive") return FALLBACK_PLANS.moderate;
  if (b === "poor" || b === "unhealthy") return FALLBACK_PLANS.poor;
  return FALLBACK_PLANS.severe;
}

export function getFallbackChatReply(
  city: string,
  band: string,
  aqi: number,
): ChatReply {
  return {
    reply: `${city} is at ${aqi} (${band}) right now. Best move: keep windows shut during rush hours, pick the metro over cabs, and shift workouts indoors if it feels hazy.`,
    suggested_actions: ["Indoor workout tips", "Mask guide"],
    disclaimer_needed: false,
  };
}
