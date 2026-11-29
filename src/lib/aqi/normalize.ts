// Deterministic India NAQI (CPCB) & US EPA AQI calculations.
// Zero external dependencies so this module can be shared cleanly with Deno Edge Functions.

export type AqiScale = "NAQI" | "US_AQI";

export interface Breakpoint {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
}

export interface PollutantConcentrations {
  pm25?: number | null; // ug/m3
  pm10?: number | null; // ug/m3
  no2?: number | null; // ug/m3
  o3?: number | null; // ug/m3
  so2?: number | null; // ug/m3
  co?: number | null; // mg/m3
}

export interface NormalizedAqiResult {
  india_naqi: number;
  us_aqi: number;
  naqi_band: string;
  us_band: string;
  dominant_pollutant: string;
  pm25_ugm3: number | null;
}

const INDIA_PM25_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
  { cLow: 30, cHigh: 60, iLow: 51, iHigh: 100 },
  { cLow: 60, cHigh: 90, iLow: 101, iHigh: 200 },
  { cLow: 90, cHigh: 120, iLow: 201, iHigh: 300 },
  { cLow: 120, cHigh: 250, iLow: 301, iHigh: 400 },
  { cLow: 250, cHigh: 500, iLow: 401, iHigh: 500 },
];

const INDIA_PM10_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
  { cLow: 50, cHigh: 100, iLow: 51, iHigh: 100 },
  { cLow: 100, cHigh: 250, iLow: 101, iHigh: 200 },
  { cLow: 250, cHigh: 350, iLow: 201, iHigh: 300 },
  { cLow: 350, cHigh: 430, iLow: 301, iHigh: 400 },
  { cLow: 430, cHigh: 600, iLow: 401, iHigh: 500 },
];

const INDIA_NO2_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
  { cLow: 40, cHigh: 80, iLow: 51, iHigh: 100 },
  { cLow: 80, cHigh: 180, iLow: 101, iHigh: 200 },
  { cLow: 180, cHigh: 280, iLow: 201, iHigh: 300 },
  { cLow: 280, cHigh: 400, iLow: 301, iHigh: 400 },
  { cLow: 400, cHigh: 600, iLow: 401, iHigh: 500 },
];

const INDIA_O3_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
  { cLow: 50, cHigh: 100, iLow: 51, iHigh: 100 },
  { cLow: 100, cHigh: 168, iLow: 101, iHigh: 200 },
  { cLow: 168, cHigh: 208, iLow: 201, iHigh: 300 },
  { cLow: 208, cHigh: 748, iLow: 301, iHigh: 400 },
  { cLow: 748, cHigh: 1000, iLow: 401, iHigh: 500 },
];

const INDIA_SO2_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
  { cLow: 40, cHigh: 80, iLow: 51, iHigh: 100 },
  { cLow: 80, cHigh: 380, iLow: 101, iHigh: 200 },
  { cLow: 380, cHigh: 800, iLow: 201, iHigh: 300 },
  { cLow: 800, cHigh: 1600, iLow: 301, iHigh: 400 },
  { cLow: 1600, cHigh: 2400, iLow: 401, iHigh: 500 },
];

const INDIA_CO_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 1.0, iLow: 0, iHigh: 50 },
  { cLow: 1.0, cHigh: 2.0, iLow: 51, iHigh: 100 },
  { cLow: 2.0, cHigh: 10.0, iLow: 101, iHigh: 200 },
  { cLow: 10.0, cHigh: 17.0, iLow: 201, iHigh: 300 },
  { cLow: 17.0, cHigh: 34.0, iLow: 301, iHigh: 400 },
  { cLow: 34.0, cHigh: 50.0, iLow: 401, iHigh: 500 },
];

// US EPA 2024 PM2.5 breakpoints (ug/m3)
const US_PM25_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 9.0, iLow: 0, iHigh: 50 },
  { cLow: 9.1, cHigh: 35.4, iLow: 51, iHigh: 100 },
  { cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150 },
  { cLow: 55.5, cHigh: 125.4, iLow: 151, iHigh: 200 },
  { cLow: 125.5, cHigh: 225.4, iLow: 201, iHigh: 300 },
  { cLow: 225.5, cHigh: 500.4, iLow: 301, iHigh: 500 },
];

const US_PM10_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 54, iLow: 0, iHigh: 50 },
  { cLow: 55, cHigh: 154, iLow: 51, iHigh: 100 },
  { cLow: 155, cHigh: 254, iLow: 101, iHigh: 150 },
  { cLow: 255, cHigh: 354, iLow: 151, iHigh: 200 },
  { cLow: 355, cHigh: 424, iLow: 201, iHigh: 300 },
  { cLow: 425, cHigh: 604, iLow: 301, iHigh: 500 },
];

export function computeSubIndex(
  concentration: number,
  breakpoints: Breakpoint[],
): number {
  if (!Number.isFinite(concentration) || concentration <= 0) return 0;

  for (const bp of breakpoints) {
    if (concentration <= bp.cHigh) {
      const clamped = Math.max(bp.cLow, concentration);
      const raw =
        ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (clamped - bp.cLow) +
        bp.iLow;
      return Math.min(500, Math.max(0, Math.round(raw)));
    }
  }
  return 500;
}

/**
 * Inverts a US EPA PM2.5 sub-index (as returned by WAQI iaqi.pm25.v)
 * back to an estimated PM2.5 concentration in ug/m3.
 */
export function usPm25IndexToUgm3(usSubIndex: number): number {
  if (!Number.isFinite(usSubIndex) || usSubIndex <= 0) return 0;
  const clamped = Math.min(500, usSubIndex);

  for (const bp of US_PM25_BREAKPOINTS) {
    if (clamped <= bp.iHigh) {
      const conc =
        ((bp.cHigh - bp.cLow) / (bp.iHigh - bp.iLow)) * (clamped - bp.iLow) +
        bp.cLow;
      return Math.round(conc * 10) / 10;
    }
  }
  return 500.4;
}

export function getIndiaNaqiBand(aqi: number): string {
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Satisfactory";
  if (aqi <= 200) return "Moderate";
  if (aqi <= 300) return "Poor";
  if (aqi <= 400) return "Very Poor";
  return "Severe";
}

export function getUsAqiBand(aqi: number): string {
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "Sensitive";
  if (aqi <= 200) return "Unhealthy";
  if (aqi <= 300) return "Very Unhealthy";
  return "Hazardous";
}

export function normalizePollutants(
  conc: PollutantConcentrations,
  overrideUsAqi?: number | null,
  overrideDominant?: string | null,
): NormalizedAqiResult {
  const naqiCandidates: Array<[string, number]> = [];
  if (conc.pm25 != null)
    naqiCandidates.push([
      "PM2.5",
      computeSubIndex(conc.pm25, INDIA_PM25_BREAKPOINTS),
    ]);
  if (conc.pm10 != null)
    naqiCandidates.push([
      "PM10",
      computeSubIndex(conc.pm10, INDIA_PM10_BREAKPOINTS),
    ]);
  if (conc.no2 != null)
    naqiCandidates.push([
      "NO2",
      computeSubIndex(conc.no2, INDIA_NO2_BREAKPOINTS),
    ]);
  if (conc.o3 != null)
    naqiCandidates.push([
      "O3",
      computeSubIndex(conc.o3, INDIA_O3_BREAKPOINTS),
    ]);
  if (conc.so2 != null)
    naqiCandidates.push([
      "SO2",
      computeSubIndex(conc.so2, INDIA_SO2_BREAKPOINTS),
    ]);
  if (conc.co != null)
    naqiCandidates.push([
      "CO",
      computeSubIndex(conc.co, INDIA_CO_BREAKPOINTS),
    ]);

  let indiaNaqi = 0;
  let dominant = overrideDominant?.toUpperCase() || "PM2.5";

  if (naqiCandidates.length > 0) {
    naqiCandidates.sort((a, b) => b[1] - a[1]);
    dominant = naqiCandidates[0][0];
    indiaNaqi = naqiCandidates[0][1];
  }

  let usAqi = overrideUsAqi != null ? Math.round(overrideUsAqi) : 0;
  if (overrideUsAqi == null) {
    const usCandidates: number[] = [];
    if (conc.pm25 != null)
      usCandidates.push(computeSubIndex(conc.pm25, US_PM25_BREAKPOINTS));
    if (conc.pm10 != null)
      usCandidates.push(computeSubIndex(conc.pm10, US_PM10_BREAKPOINTS));
    usAqi = usCandidates.length > 0 ? Math.max(...usCandidates) : indiaNaqi;
  }

  usAqi = Math.min(500, Math.max(0, usAqi));
  indiaNaqi = Math.min(500, Math.max(0, indiaNaqi));

  return {
    india_naqi: indiaNaqi,
    us_aqi: usAqi,
    naqi_band: getIndiaNaqiBand(indiaNaqi),
    us_band: getUsAqiBand(usAqi),
    dominant_pollutant: dominant,
    pm25_ugm3: conc.pm25 != null ? Math.round(conc.pm25 * 10) / 10 : null,
  };
}

export function getBandBadgeStyle(band: string): {
  bg: string;
  text: string;
} {
  switch (band) {
    case "Good":
    case "Satisfactory":
      return { bg: "bg-[#D7E8D0]", text: "text-[#2E5A27]" };
    case "Moderate":
    case "Sensitive":
      return { bg: "bg-[#F6E6C2]", text: "text-[#7A530B]" };
    case "Poor":
    case "Unhealthy":
      return { bg: "bg-[#F7DDD8]", text: "text-[#B5412C]" };
    default:
      return { bg: "bg-[#E6DDF2]", text: "text-[#5D3C8A]" };
  }
}
