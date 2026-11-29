-- Milestone 2: Server-side AQI cache table and RLS policies

CREATE TABLE IF NOT EXISTS public.aqi_cache (
  cache_key text PRIMARY KEY,
  coarse_city text NOT NULL,
  india_naqi integer NOT NULL CHECK (india_naqi >= 0 AND india_naqi <= 500),
  us_aqi integer NOT NULL CHECK (us_aqi >= 0 AND us_aqi <= 500),
  naqi_band text NOT NULL,
  us_band text NOT NULL,
  dominant_pollutant text,
  pm25_ugm3 numeric(8, 2),
  delta_yesterday integer,
  pollutants_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  weather_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  provider text NOT NULL CHECK (provider IN ('waqi', 'open-meteo')),
  attribution_json jsonb NOT NULL,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_aqi_cache_city
  ON public.aqi_cache (lower(coarse_city));

ALTER TABLE public.aqi_cache ENABLE ROW LEVEL SECURITY;

-- Authenticated users can read cached city AQI data
CREATE POLICY "aqi_cache_select_authenticated"
  ON public.aqi_cache FOR SELECT
  TO authenticated
  USING (true);

-- Direct client INSERT/UPDATE/DELETE are denied.
-- Only Supabase Edge Functions using SUPABASE_SECRET_KEY (service_role) write here.
