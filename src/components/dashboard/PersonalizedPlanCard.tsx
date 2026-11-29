"use client";

import { useState } from "react";
import {
  ArrowRight,
  Droplets,
  Dumbbell,
  Home,
  Shield,
  Sparkles,
  Sprout,
  TrainFront,
} from "lucide-react";
import type { ActionIconKey, DailyPlan } from "@/lib/genai/schemas";

interface PersonalizedPlanCardProps {
  plan: DailyPlan | null;
  loading: boolean;
}

function renderActionIcon(key: ActionIconKey) {
  const cls = "h-5 w-5 text-[var(--accent-lavender)]";
  switch (key) {
    case "window":
      return <Home className={cls} />;
    case "workout":
      return <Dumbbell className={cls} />;
    case "metro":
      return <TrainFront className={cls} />;
    case "plant":
      return <Sprout className="h-5 w-5 text-emerald-700" />;
    case "mask":
      return <Shield className={cls} />;
    case "water":
      return <Droplets className="h-5 w-5 text-sky-700" />;
  }
}

export function PersonalizedPlanCard({
  plan,
  loading,
}: PersonalizedPlanCardProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (loading && !plan) {
    return (
      <div className="animate-pulse rounded-2xl border border-[#E5D8CA] bg-[var(--bg-card)] p-5 shadow-xs backdrop-blur-md">
        <div className="h-5 w-44 rounded bg-[var(--bg-surface-muted)]" />
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-24 rounded-xl bg-[var(--bg-surface-muted)]"
            />
          ))}
        </div>
      </div>
    );
  }

  if (!plan) return null;

  const selectedAction = plan.actions.find((a) => a.id === selectedId);

  return (
    <div className="rounded-2xl border border-[#E8CEB7]/75 bg-[#F4E5D5]/74 p-5 shadow-[0_6px_28px_rgba(56,43,40,0.08)] backdrop-blur-md">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
          <Sparkles className="h-4 w-4 text-[var(--accent-amber)]" />
          <span>Your Personalized Plan</span>
        </div>

        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-sage)] px-3 py-1 text-xs font-semibold text-[#2E5A27]">
          {plan.actions.length} actions
          <ArrowRight className="h-3 w-3" />
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {plan.actions.map((action) => {
          const isSelected = selectedId === action.id;
          return (
            <button
              key={action.id}
              type="button"
              onClick={() =>
                setSelectedId((prev) =>
                  prev === action.id ? null : action.id,
                )
              }
              className={`flex flex-col items-center justify-center gap-2 rounded-xl border p-3.5 text-center transition ${
                isSelected
                  ? "border-[var(--accent-lavender)] bg-[var(--accent-lavender-soft)]/50"
                  : "border-[#E8DCD0] bg-[var(--bg-surface-muted)]/75 hover:bg-[var(--bg-surface-muted)]"
              }`}
            >
              {renderActionIcon(action.icon_key)}
              <span className="text-xs font-medium leading-snug text-[var(--text-primary)]">
                {action.title}
              </span>
            </button>
          );
        })}
      </div>

      {selectedAction && (
        <p className="mt-3 rounded-xl bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
          <span className="font-semibold text-[var(--text-primary)]">
            {selectedAction.title}:
          </span>{" "}
          {selectedAction.detail}
        </p>
      )}
    </div>
  );
}
