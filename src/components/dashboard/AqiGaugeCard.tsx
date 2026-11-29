"use client";

import { useState } from "react";
import { Info, RefreshCw, TrendingDown, TrendingUp } from "lucide-react";
import { getBandBadgeStyle, type AqiScale } from "@/lib/aqi/normalize";

export interface AqiData {
  coarse_city: string;
  india_naqi: number;
  us_aqi: number;
  naqi_band: string;
  us_band: string;
  dominant_pollutant: string | null;
  pm25_ugm3: number | null;
  delta_yesterday: number | null;
  weather_json?: { temp_c?: number | null; humidity?: number | null };
  attribution_json: {
    provider: string;
    source_name: string;
    station_name?: string;
    url: string;
    license: string;
  };
  fetched_at: string;
  is_stale?: boolean;
}

interface AqiGaugeCardProps {
  data: AqiData | null;
  scale: AqiScale;
  onToggleScale: (next: AqiScale) => void;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

const ARC_SEGMENTS = [
  { color: "#7CB368", start: 180, end: 150 },
  { color: "#C5D86D", start: 148, end: 118 },
  { color: "#E8A838", start: 116, end: 86 },
  { color: "#E07A48", start: 84, end: 54 },
  { color: "#D66853", start: 52, end: 22 },
  { color: "#9C3D3D", start: 20, end: 0 },
];

function polarToCartesian(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy - r * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
) {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  return `M ${start.x} ${start.y} A ${r} ${r} 0 0 1 ${end.x} ${end.y}`;
}

export function AqiGaugeCard({
  data,
  scale,
  onToggleScale,
  loading,
  error,
  onRetry,
}: AqiGaugeCardProps) {
  const [showInfo, setShowInfo] = useState(false);

  if (loading && !data) {
    return (
      <div className="animate-pulse rounded-2xl border border-[#E5D8CA] bg-[var(--bg-card)] p-6 shadow-xs backdrop-blur-md">
        <div className="flex items-center justify-between gap-4">
          <div className="h-28 w-40 rounded-xl bg-[var(--bg-surface-muted)]" />
          <div className="flex-1 space-y-3">
            <div className="h-6 w-20 rounded-full bg-[var(--bg-surface-muted)]" />
            <div className="h-4 w-32 rounded bg-[var(--bg-surface-muted)]" />
            <div className="h-4 w-28 rounded bg-[var(--bg-surface-muted)]" />
          </div>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-2xl border border-[#E5D8CA] bg-[var(--bg-card)] p-6 shadow-xs backdrop-blur-md">
        <p className="text-sm font-medium text-[var(--accent-terracotta)]">
          Couldn&apos;t load AQI right now.
        </p>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-lavender)] px-3.5 py-1.5 text-xs font-semibold text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const aqiValue = scale === "NAQI" ? data.india_naqi : data.us_aqi;
  const band = scale === "NAQI" ? data.naqi_band : data.us_band;
  const badgeStyle = getBandBadgeStyle(band);
  const ratio = Math.min(1, Math.max(0, aqiValue / 500));
  const pointerAngle = 180 - ratio * 180;
  const pointer = polarToCartesian(80, 78, 56, pointerAngle);

  return (
    <div className="relative rounded-2xl border border-[#E8CEB7]/75 bg-[#F4E5D5]/74 p-5 shadow-[0_6px_28px_rgba(56,43,40,0.08)] backdrop-blur-md">
      {/* Top-right controls: NAQI / US toggle + Attribution (i) */}
      <div className="mb-2 flex items-center justify-between">
        <div className="inline-flex rounded-full bg-[var(--bg-surface-muted)] p-0.5 text-[11px] font-semibold">
          {(["NAQI", "US_AQI"] as const).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => onToggleScale(opt)}
              className={`rounded-full px-2.5 py-1 transition ${
                scale === opt
                  ? "bg-white text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              {opt === "NAQI" ? "NAQI" : "US AQI"}
            </button>
          ))}
        </div>

        <button
          type="button"
          aria-label="AQI source and attribution"
          onClick={() => setShowInfo((prev) => !prev)}
          className="rounded-full p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
        >
          <Info className="h-4 w-4" />
        </button>
      </div>

      {showInfo && (
        <div className="absolute right-4 top-12 z-20 w-64 rounded-xl border border-[#E5D8CA] bg-[#FAF4ED] p-3 text-xs shadow-md">
          <p className="font-semibold text-[var(--text-primary)]">
            {data.attribution_json.provider}
          </p>
          <p className="mt-0.5 text-[var(--text-secondary)]">
            Source: {data.attribution_json.source_name}
          </p>
          {data.attribution_json.station_name && (
            <p className="mt-0.5 text-[var(--text-secondary)]">
              Station: {data.attribution_json.station_name}
            </p>
          )}
          <p className="mt-0.5 text-[var(--text-secondary)]">
            License: {data.attribution_json.license}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            Updated: {new Date(data.fetched_at).toLocaleTimeString()}
          </p>
          <a
            href={data.attribution_json.url}
            target="_blank"
            rel="noreferrer"
            className="mt-1.5 inline-block font-semibold text-[var(--accent-lavender)] hover:underline"
          >
            Provider details →
          </a>
        </div>
      )}

      <div className="flex items-center gap-4">
        {/* Semi-circular Gauge */}
        <div className="relative h-24 w-40 shrink-0">
          <svg viewBox="0 0 160 92" className="h-full w-full">
            {ARC_SEGMENTS.map((seg) => (
              <path
                key={seg.start}
                d={describeArc(80, 78, 56, seg.start, seg.end)}
                fill="none"
                stroke={seg.color}
                strokeWidth="12"
                strokeLinecap="round"
                opacity={0.9}
              />
            ))}
            <circle
              cx={pointer.x}
              cy={pointer.y}
              r="5"
              fill="#26211F"
              stroke="#FAF4ED"
              strokeWidth="2"
            />
          </svg>
          <div className="absolute inset-x-0 bottom-1 text-center">
            <span className="tabular-nums text-3xl font-bold tracking-tight">
              {aqiValue}
            </span>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              {scale === "NAQI" ? "NAQI" : "US AQI"}
            </p>
          </div>
        </div>

        {/* Status & Pollutants */}
        <div className="min-w-0 flex-1 space-y-2">
          <span
            className={`inline-block rounded-full px-3 py-0.5 text-xs font-semibold ${badgeStyle.bg} ${badgeStyle.text}`}
          >
            {band}
          </span>

          <p className="text-sm font-medium text-[var(--text-primary)]">
            PM2.5:{" "}
            <span className="tabular-nums font-semibold">
              {data.pm25_ugm3 != null ? `${data.pm25_ugm3} µg/m³` : "—"}
            </span>
          </p>

          {data.delta_yesterday != null && (
            <p
              className={`flex items-center gap-1 text-xs font-medium ${
                data.delta_yesterday > 0
                  ? "text-[var(--accent-terracotta)]"
                  : "text-emerald-700"
              }`}
            >
              {data.delta_yesterday > 0 ? (
                <TrendingUp className="h-3.5 w-3.5" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5" />
              )}
              <span>
                {data.delta_yesterday > 0
                  ? `+${data.delta_yesterday}`
                  : data.delta_yesterday}{" "}
                vs yesterday
              </span>
            </p>
          )}

          {data.is_stale && (
            <p className="text-[11px] font-medium text-[var(--accent-terracotta)]">
              Cached reading · Provider temporarily busy
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
