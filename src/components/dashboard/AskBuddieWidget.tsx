"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageSquare, Send, Settings } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { AqiScale } from "@/lib/aqi/normalize";

interface AskBuddieWidgetProps {
  coarseCity: string;
  scale: AqiScale;
  aqiBand?: string;
}

export function AskBuddieWidget({
  coarseCity,
  scale,
  aqiBand,
}: AskBuddieWidgetProps) {
  const [input, setInput] = useState("");
  const [reply, setReply] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const greeting =
    aqiBand === "Good" || aqiBand === "Satisfactory"
      ? `${coarseCity}'s air is chill today. Planning a walk or coffee run?`
      : "The air's pretty rough today. Want some survival tips? 😎";

  async function handleQuickAsk(e: React.FormEvent) {
    e.preventDefault();
    const clean = input.trim();
    if (!clean || loading) return;

    setLoading(true);
    setError(null);
    const supabase = createClient();

    const { data, error: fnErr } = await supabase.functions.invoke(
      "genai-companion",
      {
        body: {
          mode: "chat",
          coarse_city: coarseCity,
          message: clean,
          scale,
        },
      },
    );

    if (fnErr) {
      setError("Couldn't reach Buddie right now. Try again in a bit.");
      setLoading(false);
      return;
    }

    setReply(data?.reply ?? null);
    setInput("");
    setLoading(false);
  }

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[#E8CEB7]/75 bg-[#F4E5D5]/74 p-5 shadow-[0_6px_28px_rgba(56,43,40,0.08)] backdrop-blur-md">
      <div>
        <div className="flex items-center justify-between">
          <Link
            href="/chat"
            className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent-lavender)]"
          >
            <MessageSquare className="h-4 w-4 text-[var(--accent-lavender)]" />
            <span>Ask Buddie</span>
          </Link>
          <Link
            href="/chat"
            aria-label="Open full Ask Buddie chat"
            className="rounded-full p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
          >
            <Settings className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-4 space-y-2.5">
          <div className="max-w-[90%] rounded-2xl rounded-tl-sm bg-white/80 px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-primary)] shadow-2xs">
            {reply ?? greeting}
          </div>
          {error && (
            <p className="text-[11px] text-[var(--accent-terracotta)]">
              {error}
            </p>
          )}
        </div>
      </div>

      <form onSubmit={handleQuickAsk} className="mt-4 flex items-center gap-2">
        <input
          type="text"
          maxLength={400}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask me anything..."
          className="min-w-0 flex-1 rounded-full border border-[#E5D8CA] bg-[var(--bg-surface-muted)] px-4 py-2 text-xs outline-none focus:border-[var(--accent-lavender)]"
        />
        <button
          type="submit"
          disabled={loading}
          aria-label="Send question"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-lavender)] text-white transition hover:opacity-90 disabled:opacity-60"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
}
