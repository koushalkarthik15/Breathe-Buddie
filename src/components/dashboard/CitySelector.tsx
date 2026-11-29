"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Crosshair, Loader2, MapPin } from "lucide-react";

const CITY_PRESETS = [
  "Delhi",
  "Mumbai",
  "Bengaluru",
  "Hyderabad",
  "Chennai",
  "Kolkata",
  "Pune",
  "Gurugram",
  "Noida",
];

interface CitySelectorProps {
  currentCity: string;
  onSelectCity: (city: string) => void;
  onUseLocation: (lat: number, lon: number) => void;
}

export function CitySelector({
  currentCity,
  onSelectCity,
  onUseLocation,
}: CitySelectorProps) {
  const [open, setOpen] = useState(false);
  const [customCity, setCustomCity] = useState("");
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  function handleCustomSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = customCity.trim();
    if (!clean) return;
    onSelectCity(clean);
    setCustomCity("");
    setOpen(false);
  }

  function handleGeolocate() {
    setGeoError(null);
    if (!navigator.geolocation) {
      setGeoError("Geolocation is not supported in this browser.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setOpen(false);
        onUseLocation(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        setLocating(false);
        setGeoError("Location permission denied. Pick a city below.");
      },
      { timeout: 8000 },
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF4ED]/85 px-3.5 py-1.5 text-xs font-semibold shadow-sm backdrop-blur-md transition hover:bg-white/95"
      >
        <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--accent-lavender)]" />
        <span className="max-w-[140px] truncate">{currentCity}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
      </button>

      {open && (
        <div className="absolute left-0 top-11 z-50 w-72 rounded-2xl border border-[#E5D8CA] bg-[#FAF4ED] p-3.5 shadow-xl">
          <button
            type="button"
            onClick={handleGeolocate}
            disabled={locating}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-lavender-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-lavender)] transition hover:opacity-90 disabled:opacity-60"
          >
            {locating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Crosshair className="h-3.5 w-3.5" />
            )}
            <span>{locating ? "Locating..." : "Use my location"}</span>
          </button>

          {geoError && (
            <p className="mt-1.5 text-[11px] text-[var(--accent-terracotta)]">
              {geoError}
            </p>
          )}

          <div className="mt-3 flex flex-wrap gap-1.5">
            {CITY_PRESETS.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => {
                  onSelectCity(city);
                  setOpen(false);
                }}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                  city.toLowerCase() === currentCity.toLowerCase()
                    ? "bg-[var(--accent-lavender)] text-white"
                    : "bg-[var(--bg-surface-muted)] text-[var(--text-primary)] hover:bg-[#E5D8CA]"
                }`}
              >
                {city}
              </button>
            ))}
          </div>

          <form onSubmit={handleCustomSubmit} className="mt-3 flex gap-1.5">
            <input
              type="text"
              value={customCity}
              onChange={(e) => setCustomCity(e.target.value)}
              placeholder="Other city..."
              className="min-w-0 flex-1 rounded-xl border border-[#DDD0C2] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[var(--accent-lavender)]"
            />
            <button
              type="submit"
              className="rounded-xl bg-[var(--accent-lavender)] px-3 py-1.5 text-xs font-semibold text-white"
            >
              Go
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
