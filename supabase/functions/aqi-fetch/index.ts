import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { z } from "npm:zod@3.24.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const RequestSchema = z
  .object({
    city: z.string().trim().min(1).max(80).optional(),
    lat: z.number().min(-90).max(90).optional(),
    lon: z.number().min(-180).max(180).optional(),
    force_refresh: z.boolean().optional(),
  })
  .refine((d) => Boolean(d.city) || (d.lat != null && d.lon != null), {
    message: "Provide either city or lat/lon coordinates.",
  });

const WaqiResponseSchema = z.object({
  status: z.string(),
  data: z.object({
    aqi: z.union([z.number(), z.string()]),
    attributions: z
      .array(z.object({ url: z.string(), name: z.string() }))
      .optional(),
    city: z
      .object({
        name: z.string(),
        geo: z.array(z.number()).optional(),
        url: z.string().optional(),
      })
      .optional(),
    dominentpol: z.string().optional(),
    iaqi: z.record(z.object({ v: z.number() })).optional(),
    forecast: z
      .object({
        daily: z
          .object({
            pm25: z
              .array(
                z.object({
                  avg: z.number(),
                  day: z.string(),
                }),
              )
              .optional(),
          })
          .optional(),
      })
      .optional(),
  }),
});

interface Breakpoint {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
}

const INDIA_PM25_BP: Breakpoint[] = [
  { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
  { cLow: 30, cHigh: 60, iLow: 51, iHigh: 100 },
  { cLow: 60, cHigh: 90, iLow: 101, iHigh: 200 },
  { cLow: 90, cHigh: 120, iLow: 201, iHigh: 300 },
  { cLow: 120, cHigh: 250, iLow: 301, iHigh: 400 },
  { cLow: 250, cHigh: 500, iLow: 401, iHigh: 500 },
];

const US_PM25_BP: Breakpoint[] = [
  { cLow: 0, cHigh: 9.0, iLow: 0, iHigh: 50 },
  { cLow: 9.1, cHigh: 35.4, iLow: 51, iHigh: 100 },
  { cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150 },
  { cLow: 55.5, cHigh: 125.4, iLow: 151, iHigh: 200 },
  { cLow: 125.5, cHigh: 225.4, iLow: 201, iHigh: 300 },
  { cLow: 225.5, cHigh: 500.4, iLow: 301, iHigh: 500 },
];

function computeSubIndex(conc: number, bps: Breakpoint[]): number {
  if (!Number.isFinite(conc) || conc <= 0) return 0;
  for (const bp of bps) {
    if (conc <= bp.cHigh) {
      const clamped = Math.max(bp.cLow, conc);
      return Math.min(
        500,
        Math.max(
          0,
          Math.round(
            ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) *
              (clamped - bp.cLow) +
              bp.iLow,
          ),
        ),
      );
    }
  }
  return 500;
}

function usPm25IndexToUgm3(usIdx: number): number {
  if (!Number.isFinite(usIdx) || usIdx <= 0) return 0;
  const clamped = Math.min(500, usIdx);
  for (const bp of US_PM25_BP) {
    if (clamped <= bp.iHigh) {
      const conc =
        ((bp.cHigh - bp.cLow) / (bp.iHigh - bp.iLow)) * (clamped - bp.iLow) +
        bp.cLow;
      return Math.round(conc * 10) / 10;
    }
  }
  return 500.4;
}

function getIndiaNaqiBand(aqi: number): string {
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Satisfactory";
  if (aqi <= 200) return "Moderate";
  if (aqi <= 300) return "Poor";
  if (aqi <= 400) return "Very Poor";
  return "Severe";
}

function getUsAqiBand(aqi: number): string {
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "Sensitive";
  if (aqi <= 200) return "Unhealthy";
  if (aqi <= 300) return "Very Unhealthy";
  return "Hazardous";
}

async function fetchWithTimeout(
  url: string,
  init?: RequestInit,
  timeoutMs = 5000,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export interface AqiQueryParams {
  city?: string;
  lat?: number;
  lon?: number;
}

export interface NormalizedAqiPayload {
  coarse_city: string;
  india_naqi: number;
  us_aqi: number;
  naqi_band: string;
  us_band: string;
  dominant_pollutant: string;
  pm25_ugm3: number | null;
  delta_yesterday: number | null;
  pollutants_json: Record<string, number | null>;
  weather_json: Record<string, number | null>;
  provider: string;
  attribution_json: {
    provider: string;
    source_name: string;
    url: string;
    license: string;
  };
}

export interface AqiProvider {
  name: string;
  fetch: (params: AqiQueryParams) => Promise<NormalizedAqiPayload>;
}

function extractCleanCityName(rawName: string | undefined, fallback?: string): string {
  if (fallback && fallback.trim()) return fallback.trim();
  if (!rawName) return "Delhi";
  const withoutParens = rawName.split("(")[0]?.trim() ?? "";
  const parts = withoutParens
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 3) {
    // e.g. "Major Dhyan Chand National Stadium, Delhi, Delhi, India" -> "Delhi"
    return parts[parts.length - 2] || parts[0];
  }
  return parts[0] || "Delhi";
}

export async function fetchFromWaqi(
  params: { city?: string; lat?: number; lon?: number },
  token: string,
) {
  const target =
    params.lat != null && params.lon != null
      ? `geo:${params.lat};${params.lon}`
      : encodeURIComponent(params.city ?? "Delhi");

  const res = await fetchWithTimeout(
    `https://api.waqi.info/feed/${target}/?token=${token}`,
  );
  if (!res.ok) throw new Error(`WAQI HTTP ${res.status}`);

  const raw = await res.json();
  const parsed = WaqiResponseSchema.parse(raw);
  if (parsed.status !== "ok") throw new Error(`WAQI status: ${parsed.status}`);

  const d = parsed.data;
  const usAqi = typeof d.aqi === "number" ? d.aqi : Number(d.aqi) || 0;
  const pm25Sub = d.iaqi?.pm25?.v ?? null;
  const pm25Ugm3 = pm25Sub != null ? usPm25IndexToUgm3(pm25Sub) : null;
  const indiaNaqi =
    pm25Ugm3 != null ? computeSubIndex(pm25Ugm3, INDIA_PM25_BP) : usAqi;

  // Compute yesterday delta if forecast.daily.pm25 includes yesterday
  let deltaYesterday: number | null = null;
  const dailyPm25 = d.forecast?.daily?.pm25;
  if (dailyPm25 && dailyPm25.length >= 2 && pm25Sub != null) {
    const yesterdayDate = new Date(Date.now() - 86400_000)
      .toISOString()
      .slice(0, 10);
    const yEntry = dailyPm25.find((item) => item.day === yesterdayDate);
    if (yEntry) {
      const yNaqi = computeSubIndex(
        usPm25IndexToUgm3(yEntry.avg),
        INDIA_PM25_BP,
      );
      deltaYesterday = indiaNaqi - yNaqi;
    }
  }

  const fullStationName = d.city?.name?.trim() || params.city || "Delhi";
  const cityName = extractCleanCityName(d.city?.name, params.city);
  const primaryAttr = d.attributions?.[0];

  return {
    coarse_city: cityName,
    india_naqi: Math.min(500, Math.max(0, indiaNaqi)),
    us_aqi: Math.min(500, Math.max(0, Math.round(usAqi))),
    naqi_band: getIndiaNaqiBand(indiaNaqi),
    us_band: getUsAqiBand(usAqi),
    dominant_pollutant: (d.dominentpol || "pm25").toUpperCase(),
    pm25_ugm3: pm25Ugm3,
    delta_yesterday: deltaYesterday,
    pollutants_json: {
      pm25: pm25Ugm3,
      pm10: d.iaqi?.pm10?.v ?? null,
      no2: d.iaqi?.no2?.v ?? null,
      o3: d.iaqi?.o3?.v ?? null,
      so2: d.iaqi?.so2?.v ?? null,
      co: d.iaqi?.co?.v ?? null,
    },
    weather_json: {
      temp_c: d.iaqi?.t?.v ?? null,
      humidity: d.iaqi?.h?.v ?? null,
    },
    provider: "waqi" as const,
    attribution_json: {
      provider: "World Air Quality Index Project (WAQI)",
      source_name: primaryAttr?.name ?? "Regional Monitoring Agency",
      station_name: fullStationName,
      url: primaryAttr?.url ?? "https://waqi.info/",
      license: "WAQI Non-Commercial Terms",
    },
  };
}

async function reverseGeocodeCity(
  lat: number,
  lon: number,
): Promise<string | null> {
  try {
    const res = await fetchWithTimeout(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=10`,
      { headers: { "User-Agent": "BreatheBuddie/1.0" } },
      3000,
    );
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data?.address ?? {};
    return (
      addr.city ||
      addr.town ||
      addr.state_district ||
      addr.county ||
      addr.state ||
      null
    );
  } catch {
    return null;
  }
}

async function geocodeCityFallback(
  rawCity: string,
): Promise<{ latitude: number; longitude: number; name: string }> {
  const candidates = [
    rawCity.trim(),
    ...rawCity
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  ];
  const tried = new Set<string>();
  for (const candidate of candidates) {
    if (!candidate || tried.has(candidate.toLowerCase())) continue;
    tried.add(candidate.toLowerCase());
    const geoRes = await fetchWithTimeout(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(candidate)}&count=1&language=en&format=json`,
    );
    if (!geoRes.ok) continue;
    const geoJson = await geoRes.json();
    const first = geoJson?.results?.[0];
    if (first) {
      return {
        latitude: first.latitude,
        longitude: first.longitude,
        name: first.name,
      };
    }
  }
  throw new Error("City not found in Open-Meteo Geocoding");
}

export async function fetchFromOpenMeteo(params: {
  city?: string;
  lat?: number;
  lon?: number;
}) {
  let lat = params.lat;
  let lon = params.lon;
  let cityName = params.city ?? "";

  let reverseCityPromise: Promise<string | null> | null = null;
  if (lat == null || lon == null) {
    const first = await geocodeCityFallback(cityName || "Delhi");
    lat = first.latitude;
    lon = first.longitude;
    cityName = first.name;
  } else if (!cityName) {
    reverseCityPromise = reverseGeocodeCity(lat, lon);
  }

  const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=pm2_5,pm10,nitrogen_dioxide,ozone,sulphur_dioxide,carbon_monoxide,us_aqi`;
  const [aqRes, resolvedCity] = await Promise.all([
    fetchWithTimeout(aqUrl),
    reverseCityPromise ?? Promise.resolve(null),
  ]);
  if (!cityName) {
    cityName = resolvedCity ?? "Your Location";
  }
  if (!aqRes.ok) throw new Error(`Open-Meteo AQ HTTP ${aqRes.status}`);
  const aq = await aqRes.json();

  const cur = aq.current ?? {};
  const pm25 = typeof cur.pm2_5 === "number" ? cur.pm2_5 : null;
  const usAqi =
    typeof cur.us_aqi === "number"
      ? Math.round(cur.us_aqi)
      : pm25 != null
        ? computeSubIndex(pm25, US_PM25_BP)
        : 0;
  const indiaNaqi = pm25 != null ? computeSubIndex(pm25, INDIA_PM25_BP) : usAqi;

  return {
    coarse_city: cityName,
    india_naqi: Math.min(500, Math.max(0, indiaNaqi)),
    us_aqi: Math.min(500, Math.max(0, usAqi)),
    naqi_band: getIndiaNaqiBand(indiaNaqi),
    us_band: getUsAqiBand(usAqi),
    dominant_pollutant: "PM2.5",
    pm25_ugm3: pm25 != null ? Math.round(pm25 * 10) / 10 : null,
    delta_yesterday: null,
    pollutants_json: {
      pm25,
      pm10: cur.pm10 ?? null,
      no2: cur.nitrogen_dioxide ?? null,
      o3: cur.ozone ?? null,
      so2: cur.sulphur_dioxide ?? null,
      co: cur.carbon_monoxide ?? null,
    },
    weather_json: {},
    provider: "open-meteo" as const,
    attribution_json: {
      provider: "Open-Meteo Air Quality",
      source_name: "Copernicus Atmosphere Monitoring Service (CAMS)",
      url: "https://open-meteo.com/",
      license: "CC BY 4.0",
    },
  };
}

export async function fetchFromGoogleAirQuality(
  params: AqiQueryParams,
  apiKey: string,
): Promise<NormalizedAqiPayload> {
  let lat = params.lat;
  let lon = params.lon;
  let cityName = params.city ?? "";

  if (lat == null || lon == null) {
    const lookupCity = cityName || "Delhi";
    const geoRes = await fetchWithTimeout(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(lookupCity)}&count=1&language=en&format=json`,
    );
    if (!geoRes.ok) throw new Error(`Geocoding HTTP ${geoRes.status}`);
    const geoJson = await geoRes.json();
    const first = geoJson?.results?.[0];
    if (!first) throw new Error("City not found for Google Air Quality lookup");
    lat = first.latitude;
    lon = first.longitude;
    cityName = first.name;
  } else if (!cityName) {
    cityName = (await reverseGeocodeCity(lat, lon)) ?? "Your Location";
  }

  const res = await fetchWithTimeout(
    `https://airquality.googleapis.com/v1/currentConditions:lookup?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location: { latitude: lat, longitude: lon },
        extraComputations: [
          "POLLUTANT_CONCENTRATION",
          "DOMINANT_POLLUTANT_CONCENTRATION",
        ],
      }),
    },
  );
  if (!res.ok) throw new Error(`Google AQ HTTP ${res.status}`);
  const raw = await res.json();

  const pollutants = Array.isArray(raw.pollutants) ? raw.pollutants : [];
  const findPollutant = (code: string): number | null => {
    const entry = pollutants.find(
      (p: { code?: string; concentration?: { value?: number } }) =>
        p.code === code,
    );
    return typeof entry?.concentration?.value === "number"
      ? entry.concentration.value
      : null;
  };

  const pm25 = findPollutant("pm25");
  const indexes = Array.isArray(raw.indexes) ? raw.indexes : [];
  const uaqiEntry = indexes.find(
    (idx: { code?: string; aqi?: number }) => idx.code === "uaqi",
  );
  const usAqi =
    typeof uaqiEntry?.aqi === "number"
      ? Math.round(uaqiEntry.aqi)
      : pm25 != null
        ? computeSubIndex(pm25, US_PM25_BP)
        : 0;
  const indiaNaqi = pm25 != null ? computeSubIndex(pm25, INDIA_PM25_BP) : usAqi;
  const dominant =
    typeof uaqiEntry?.dominantPollutant === "string"
      ? uaqiEntry.dominantPollutant.toUpperCase()
      : "PM2.5";

  return {
    coarse_city: cityName,
    india_naqi: Math.min(500, Math.max(0, indiaNaqi)),
    us_aqi: Math.min(500, Math.max(0, usAqi)),
    naqi_band: getIndiaNaqiBand(indiaNaqi),
    us_band: getUsAqiBand(usAqi),
    dominant_pollutant: dominant,
    pm25_ugm3: pm25 != null ? Math.round(pm25 * 10) / 10 : null,
    delta_yesterday: null,
    pollutants_json: {
      pm25,
      pm10: findPollutant("pm10"),
      no2: findPollutant("no2"),
      o3: findPollutant("o3"),
      so2: findPollutant("so2"),
      co: findPollutant("co"),
    },
    weather_json: {},
    provider: "google-air-quality",
    attribution_json: {
      provider: "Google Maps Platform Air Quality API",
      source_name: "Google Air Quality",
      url: "https://developers.google.com/maps/documentation/air-quality",
      license: "Google Maps Platform Terms",
    },
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const publishableKey =
      Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ??
      Deno.env.get("SUPABASE_ANON_KEY") ??
      "";
    const secretKey =
      Deno.env.get("SUPABASE_SECRET_KEY") ??
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
      "";

    const authHeader = req.headers.get("Authorization") ?? "";
    const userClient = createClient(supabaseUrl, publishableKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authErr,
    } = await userClient.auth.getUser();
    if (authErr || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = RequestSchema.parse(await req.json());
    const cacheKey =
      body.lat != null && body.lon != null
        ? `coords:${body.lat.toFixed(2)}:${body.lon.toFixed(2)}`
        : `city:${(body.city ?? "delhi").toLowerCase().replace(/\s+/g, "-")}`;

    const adminClient = createClient(supabaseUrl, secretKey);

    const { data: cached } = await adminClient
      .from("aqi_cache")
      .select("*")
      .eq("cache_key", cacheKey)
      .maybeSingle();

    if (
      cached &&
      !body.force_refresh &&
      new Date(cached.expires_at).getTime() > Date.now()
    ) {
      return new Response(
        JSON.stringify({ ...cached, is_stale: false, cache_hit: true }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const providerMode = (
      Deno.env.get("AQI_PROVIDER_MODE") ?? "hackathon"
    ).toLowerCase();
    const waqiToken = Deno.env.get("WAQI_API_TOKEN");
    const googleAqKey = Deno.env.get("GOOGLE_AQ_API_KEY");

    const providers: AqiProvider[] = [];
    if (providerMode === "commercial" && googleAqKey) {
      providers.push({
        name: "google-air-quality",
        fetch: (p) => fetchFromGoogleAirQuality(p, googleAqKey),
      });
    }
    if (waqiToken) {
      providers.push({
        name: "waqi",
        fetch: (p) => fetchFromWaqi(p, waqiToken),
      });
    }
    providers.push({
      name: "open-meteo",
      fetch: (p) => fetchFromOpenMeteo(p),
    });

    let freshData: NormalizedAqiPayload | null = null;
    for (const provider of providers) {
      try {
        freshData = await provider.fetch(body);
        break;
      } catch (err) {
        console.warn(`${provider.name} failed, trying next provider:`, err);
      }
    }

    if (!freshData) {
      if (cached) {
        return new Response(
          JSON.stringify({ ...cached, is_stale: true, cache_hit: true }),
          {
            status: 200,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }

      return new Response(
        JSON.stringify({
          error: "AQI providers temporarily unavailable",
          code: "AQI_UNAVAILABLE",
        }),
        {
          status: 503,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 20 * 60_000).toISOString();
    const row = {
      cache_key: cacheKey,
      ...freshData,
      fetched_at: now.toISOString(),
      expires_at: expiresAt,
    };

    await adminClient.from("aqi_cache").upsert(row, { onConflict: "cache_key" });

    console.info(
      JSON.stringify({
        event: "aqi_fetch_ok",
        provider: row.provider,
        city: row.coarse_city,
        india_naqi: row.india_naqi,
        us_aqi: row.us_aqi,
      }),
    );

    return new Response(
      JSON.stringify({ ...row, is_stale: false, cache_hit: false }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : "Bad request",
      }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
