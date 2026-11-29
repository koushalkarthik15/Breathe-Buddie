"use client";

import Link from "next/link";
import { ArrowRight, Lightbulb } from "lucide-react";

interface DailyInsightBannerProps {
  headlineTip: string | null;
  loading: boolean;
}

export function DailyInsightBanner({
  headlineTip,
  loading,
}: DailyInsightBannerProps) {
  if (loading && !headlineTip) {
    return (
      <div className="animate-pulse rounded-2xl border border-[#E5D8CA] bg-[var(--bg-card)] p-5 shadow-xs backdrop-blur-md">
        <div className="h-4 w-36 rounded bg-[var(--bg-surface-muted)]" />
        <div className="mt-3 h-4 w-full rounded bg-[var(--bg-surface-muted)]" />
        <div className="mt-2 h-4 w-2/3 rounded bg-[var(--bg-surface-muted)]" />
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#E8CEB7]/75 bg-[#F4E5D5]/74 p-5 shadow-[0_6px_28px_rgba(56,43,40,0.08)] backdrop-blur-md">
      <div className="flex items-stretch gap-3.5">
        <div className="w-[3px] shrink-0 rounded-full bg-[var(--accent-lavender)]" />
        <div>
          <div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
            <Lightbulb className="h-4 w-4 text-[var(--accent-amber)]" />
            <span>Breathe Better Today</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
            {headlineTip ??
              "Keep windows closed, try indoor workouts and avoid unnecessary travel."}
          </p>
        </div>
      </div>

      <Link
        href="/chat"
        aria-label="Open Ask Buddie chat"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-lavender)] text-white transition hover:opacity-90"
      >
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
