"use client";

import {
  ArrowRight,
  Check,
  Clock,
  Footprints,
  Home,
  Loader2,
  Recycle,
  Sprout,
  Target,
  TrainFront,
  Trophy,
} from "lucide-react";

export interface QuestItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  xp_reward: number;
  co2_saved_kg: number;
  category: string;
  icon_key: string;
  is_bonus: boolean;
}

interface DailyQuestsCardProps {
  quests: QuestItem[];
  completedQuestIds: Set<string>;
  completingId: string | null;
  hoursLeftLabel: string;
  onCompleteQuest: (questId: string) => void;
}

function renderQuestIcon(key: string) {
  const cls = "h-4 w-4 shrink-0";
  switch (key) {
    case "metro":
      return <TrainFront className={`${cls} text-emerald-700`} />;
    case "window":
      return <Home className={`${cls} text-[var(--accent-lavender)]`} />;
    case "bottle":
      return <Recycle className={`${cls} text-emerald-700`} />;
    case "walk":
      return <Footprints className={`${cls} text-[var(--accent-amber)]`} />;
    default:
      return <Sprout className={`${cls} text-emerald-700`} />;
  }
}

export function DailyQuestsCard({
  quests,
  completedQuestIds,
  completingId,
  hoursLeftLabel,
  onCompleteQuest,
}: DailyQuestsCardProps) {
  const coreQuests = quests.filter((q) => !q.is_bonus).slice(0, 3);
  const completedCount = coreQuests.filter((q) =>
    completedQuestIds.has(q.id),
  ).length;
  const allDone = coreQuests.length > 0 && completedCount >= 3;

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[#E8CEB7]/75 bg-[#F4E5D5]/74 p-5 shadow-[0_6px_28px_rgba(56,43,40,0.08)] backdrop-blur-md">
      <div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <Target className="h-4 w-4 text-[var(--accent-lavender)]" />
            <span>Daily Quests</span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-surface-muted)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)]">
            <Clock className="h-3 w-3" />
            {hoursLeftLabel}
          </span>
        </div>

        <div className="mt-3.5 divide-y divide-[#E8DACB]/70">
          {coreQuests.map((quest) => {
            const done = completedQuestIds.has(quest.id);
            const busy = completingId === quest.id;
            return (
              <button
                key={quest.id}
                type="button"
                disabled={done || busy}
                onClick={() => onCompleteQuest(quest.id)}
                className="flex w-full items-center justify-between gap-2 py-2.5 text-left transition hover:opacity-85 disabled:cursor-default"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  {renderQuestIcon(quest.icon_key)}
                  <span
                    className={`truncate text-xs font-medium ${
                      done
                        ? "text-[var(--text-secondary)] line-through"
                        : "text-[var(--text-primary)]"
                    }`}
                  >
                    {quest.title}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-xs font-semibold text-[#C86432]">
                    +{quest.xp_reward} XP
                  </span>
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-lavender)]" />
                  ) : done ? (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent-sage)] text-[#2E5A27]">
                      <Check className="h-3 w-3" />
                    </span>
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div
        className={`mt-4 flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-center text-xs font-semibold ${
          allDone
            ? "bg-[var(--accent-sage)] text-[#2E5A27]"
            : "bg-[#6D4C9E] text-white"
        }`}
      >
        <Trophy className="h-3.5 w-3.5 shrink-0 text-[var(--accent-amber)]" />
        <span>
          {allDone
            ? "Eco Champion badge unlocked today!"
            : `Complete ${3 - completedCount} more quest${3 - completedCount === 1 ? "" : "s"} for Eco Champion!`}
        </span>
      </div>
    </div>
  );
}
