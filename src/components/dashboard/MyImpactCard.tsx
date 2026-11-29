"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Globe, Leaf, Share2, Star, Trees } from "lucide-react";

interface MyImpactCardProps {
  monthlyCo2Kg: number;
  greenActionsCount: number;
  totalXp: number;
  footprintReductionPct: number;
  coarseCity: string;
}

export function MyImpactCard({
  monthlyCo2Kg,
  greenActionsCount,
  totalXp,
  footprintReductionPct,
  coarseCity,
}: MyImpactCardProps) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const text = `I've avoided ${monthlyCo2Kg.toFixed(1)} kg of CO₂ in ${coarseCity} this month (${totalXp} Eco XP) on BreatheBuddie! 🌿`;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "My BreatheBuddie Impact", text });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E8CEB7]/75 bg-[#F4E5D5]/74 p-5 shadow-[0_6px_28px_rgba(56,43,40,0.08)] backdrop-blur-md">
      {/* Subtle Delhi skyline silhouette at bottom */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 44"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-9 w-full text-[#3A322F]/[0.07]"
        fill="currentColor"
      >
        <path d="M0 44V30h18v-8h12v8h16V18h10v12h14V24h16v6h14V14l8-8 8 8v16h18V22h14v8h16V10h8v20h18V20h20v10h14V16h12v14h18V24h14v6h16V12l10-6 10 6v18h18V22h14v8h16V18h12v12h20v14H0z" />
      </svg>

      <div className="relative z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <Leaf className="h-4 w-4 text-emerald-700" />
            <span>My Impact</span>
          </div>

          <button
            type="button"
            onClick={() => void handleShare()}
            aria-label="Share impact summary"
            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
          >
            <Share2 className="h-3.5 w-3.5" />
            {copied && <span>Copied!</span>}
          </button>
        </div>

        <div className="mt-3 flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--accent-sage)]/80">
            <Leaf className="h-6 w-6 text-emerald-700" />
          </div>
          <div>
            <p className="text-[11px] text-[var(--text-secondary)]">
              You&apos;ve avoided an estimated
            </p>
            <p className="tabular-nums text-2xl font-bold leading-tight text-[var(--text-primary)]">
              {monthlyCo2Kg.toFixed(1)} kg
            </p>
            <p className="text-[11px] text-[var(--text-secondary)]">
              of CO₂ this month!
            </p>
          </div>
        </div>
      </div>

      <div className="relative z-10 mt-4">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-[var(--bg-surface-muted)]/90 p-2">
            <Trees className="mx-auto mb-0.5 h-3.5 w-3.5 text-emerald-700" />
            <p className="tabular-nums text-sm font-bold">{greenActionsCount}</p>
            <p className="text-[10px] text-[var(--text-secondary)]">
              Green Actions
            </p>
          </div>
          <div className="rounded-xl bg-[var(--bg-surface-muted)]/90 p-2">
            <Star className="mx-auto mb-0.5 h-3.5 w-3.5 text-[var(--accent-amber)]" />
            <p className="tabular-nums text-sm font-bold">{totalXp}</p>
            <p className="text-[10px] text-[var(--text-secondary)]">Eco XP</p>
          </div>
          <div className="rounded-xl bg-[var(--bg-surface-muted)]/90 p-2">
            <Globe className="mx-auto mb-0.5 h-3.5 w-3.5 text-[var(--accent-lavender)]" />
            <p className="tabular-nums text-sm font-bold">
              {footprintReductionPct}%
            </p>
            <p className="text-[10px] text-[var(--text-secondary)]">
              Lower Footprint
            </p>
          </div>
        </div>

        <div className="mt-2.5 flex justify-end">
          <Link
            href="/impact"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-primary)] hover:text-[var(--accent-lavender)]"
          >
            <span>See details</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
