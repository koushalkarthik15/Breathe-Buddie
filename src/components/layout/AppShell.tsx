"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  CheckSquare,
  CloudSun,
  Flame,
  Home,
  Leaf,
  LogOut,
  MapPin,
  MessageSquare,
  TrendingUp,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { CitySelector } from "@/components/dashboard/CitySelector";

interface AppShellProps {
  displayName: string;
  username: string;
  coarseCity: string;
  aqiScalePref: "NAQI" | "US_AQI";
  currentStreak?: number;
  pendingRequestsCount?: number;
  weatherTempC?: number | null;
  onSelectCity?: (city: string) => void;
  onUseLocation?: (lat: number, lon: number) => void;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/quests", label: "Quests", icon: CheckSquare },
  { href: "/chat", label: "Ask Buddie", icon: MessageSquare },
  { href: "/friends", label: "Friends", icon: Users },
  { href: "/impact", label: "My Impact", icon: TrendingUp },
];

export function AppShell({
  displayName,
  username,
  coarseCity,
  aqiScalePref,
  currentStreak = 0,
  pendingRequestsCount = 0,
  weatherTempC,
  onSelectCity,
  onUseLocation,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const initial = (displayName || username || "B").charAt(0).toUpperCase();
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setNotifOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Left Sidebar matching mockup */}
      <aside className="relative hidden w-[210px] shrink-0 flex-col justify-between overflow-hidden bg-[#382B28] p-5 text-white lg:flex">
        {/* Delhi Metro bottom photo with smooth charcoal gradient */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-48 opacity-70"
        >
          <Image
            src="/images/delhi-metro.jpg"
            alt=""
            fill
            unoptimized
            sizes="210px"
            className="object-cover"
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-52 bg-gradient-to-b from-[#382B28] via-[#382B28]/60 to-transparent"
        />

        <div className="relative z-10">
          <Link href="/" className="flex flex-col items-center text-center">
            <Leaf className="mb-1.5 h-5 w-5 text-[#73916A]" />
            <span className="font-serif-display text-xl font-semibold leading-tight tracking-tight">
              Breathe
              <br />
              Buddie
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="mt-7 space-y-1.5">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-[#70499A] text-white shadow-sm"
                      : "text-white/80 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="relative z-10 mb-20 space-y-2">
          <div className="rounded-2xl border border-white/10 bg-[#2A2320]/85 p-3.5 text-center backdrop-blur-md">
            <div className="flex items-center justify-center gap-1.5 text-xs text-white/80">
              <Flame className="h-4 w-4 text-[var(--accent-amber)]" />
              <span>Clean Air Streak</span>
            </div>
            <p className="mt-1 text-xl font-bold text-[var(--accent-amber)]">
              {currentStreak} {currentStreak === 1 ? "day" : "days"}
            </p>
          </div>
          <p className="text-center text-[11px] text-white/80">@{username}</p>
        </div>
      </aside>

      {/* Main Content Area (sticky full-viewport hero backdrop on Home only) */}
      <div className="relative flex flex-1 flex-col overflow-x-clip pb-20 lg:pb-0">
        {pathname === "/" && (
          <div
            aria-hidden="true"
            className="pointer-events-none sticky top-0 z-0 -mb-[100dvh] h-[100dvh] w-full overflow-hidden"
          >
            <Image
              src="/images/delhi-india-gate.jpg"
              alt=""
              fill
              priority
              unoptimized
              sizes="(max-width: 1024px) 100vw, calc(100vw - 210px)"
              className="object-cover object-[34%_18%] sm:object-[46%_20%] lg:object-center opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#F4E5D5]/50 via-[#F4E5D5]/15 to-[#382B28]/10" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#382B28]/10 via-transparent to-[#F4E5D5]/80" />
          </div>
        )}

        {/* Top Utility Bar */}
        <header className="relative z-40 mx-auto flex w-full max-w-[1220px] items-center justify-between px-5 pt-4 pb-2 sm:px-8">
          <div className="flex items-center gap-2.5">
            {onSelectCity && onUseLocation ? (
              <CitySelector
                currentCity={coarseCity}
                onSelectCity={onSelectCity}
                onUseLocation={onUseLocation}
              />
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF4ED]/85 px-3.5 py-1.5 text-xs font-semibold shadow-sm backdrop-blur-md">
                <MapPin className="h-3.5 w-3.5 text-[var(--accent-lavender)]" />
                {coarseCity}
              </span>
            )}

            <span className="hidden items-center gap-1.5 rounded-full bg-[#FAF4ED]/80 px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] shadow-sm backdrop-blur-md sm:inline-flex">
              <CloudSun className="h-3.5 w-3.5 text-[var(--accent-amber)]" />
              {weatherTempC != null ? `${Math.round(weatherTempC)}°C Haze` : "Haze"}
            </span>

            <span className="rounded-full bg-[#FAF4ED]/75 px-3 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] backdrop-blur-md">
              {aqiScalePref === "NAQI" ? "India NAQI" : "US AQI"}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Notifications"
                aria-expanded={notifOpen}
                className="relative flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF4ED]/85 text-[var(--text-primary)] shadow-sm backdrop-blur-md transition hover:bg-white/95"
              >
                <Bell className="h-4 w-4" />
                {pendingRequestsCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[var(--accent-terracotta)]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-11 z-50 w-64 rounded-2xl border border-[#E5D8CA] bg-[#FAF4ED] p-3.5 shadow-lg">
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    Notifications
                  </p>
                  {pendingRequestsCount > 0 ? (
                    <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                      You have{" "}
                      <span className="font-semibold text-[var(--accent-terracotta)]">
                        {pendingRequestsCount}
                      </span>{" "}
                      pending friend{" "}
                      {pendingRequestsCount === 1 ? "request" : "requests"}.
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                      You&apos;re all caught up! No new notifications.
                    </p>
                  )}
                  <Link
                    href="/friends"
                    onClick={() => setNotifOpen(false)}
                    className="mt-3 inline-flex w-full items-center justify-center rounded-xl bg-[var(--accent-lavender-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-lavender)] transition hover:opacity-90"
                  >
                    {pendingRequestsCount > 0
                      ? "Review in Friends →"
                      : "Open Friends →"}
                  </Link>
                </div>
              )}
            </div>

            <Link
              href="/settings"
              title={`${displayName} — Account Settings`}
              aria-label="Account settings"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-lavender)] text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
            >
              {initial}
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="flex h-9 items-center gap-1.5 rounded-full bg-[#FAF4ED]/85 px-3 text-xs font-medium text-[var(--text-secondary)] shadow-sm backdrop-blur-md hover:text-[var(--text-primary)]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </header>

        <main className="relative z-10 mx-auto w-full max-w-[1220px] flex-1 px-5 pb-8 pt-2 sm:px-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-around border-t border-[#E5D8CA] bg-[#FAF4ED]/95 py-2 backdrop-blur-md lg:hidden"
      >
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium ${
                active
                  ? "text-[var(--accent-lavender)]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
