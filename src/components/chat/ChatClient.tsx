"use client";

import { useState } from "react";
import { AlertCircle, Loader2, Send, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { AqiScale } from "@/lib/aqi/normalize";
import { AppShell } from "@/components/layout/AppShell";

export interface ChatMessageRow {
  id: string;
  role: "user" | "assistant";
  content: string;
  suggested_actions: string[];
  disclaimer_needed: boolean;
  created_at: string;
}

interface ChatClientProps {
  userId: string;
  displayName: string;
  username: string;
  coarseCity: string;
  aqiScalePref: AqiScale;
  initialMessages: ChatMessageRow[];
}

const STARTER_PROMPTS = [
  "Can I run outdoors today?",
  "Metro vs cab aaj?",
  "Best indoor air tips?",
];

export function ChatClient({
  userId,
  displayName,
  username,
  coarseCity,
  aqiScalePref,
  initialMessages,
}: ChatClientProps) {
  const [messages, setMessages] = useState<ChatMessageRow[]>(initialMessages);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendMessage(text: string) {
    const clean = text.trim();
    if (!clean || sending) return;

    setSending(true);
    setError(null);
    const optimisticUser: ChatMessageRow = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: clean,
      suggested_actions: [],
      disclaimer_needed: false,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);
    setInput("");

    const supabase = createClient();
    const { data, error: fnErr } = await supabase.functions.invoke(
      "genai-companion",
      {
        body: {
          mode: "chat",
          coarse_city: coarseCity,
          message: clean,
          scale: aqiScalePref,
        },
      },
    );

    if (fnErr || !data?.reply) {
      setError(
        fnErr?.message ?? "Buddie is taking a chai break. Try again shortly.",
      );
      setSending(false);
      return;
    }

    const assistantMsg: ChatMessageRow = {
      id: `assistant-${Date.now()}`,
      role: "assistant",
      content: data.reply,
      suggested_actions: Array.isArray(data.suggested_actions)
        ? data.suggested_actions
        : [],
      disclaimer_needed: Boolean(data.disclaimer_needed),
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, assistantMsg]);
    setSending(false);
  }

  async function handleClearHistory() {
    const supabase = createClient();
    await supabase.from("chat_messages").delete().eq("user_id", userId);
    setMessages([]);
  }

  return (
    <AppShell
      displayName={displayName}
      username={username}
      coarseCity={coarseCity}
      aqiScalePref={aqiScalePref}
    >
      <div className="mx-auto flex h-[calc(100vh-11rem)] max-w-3xl flex-col rounded-2xl border border-[#E8CEB7] bg-[#FAF4ED] p-5 shadow-[0_4px_20px_rgba(56,43,40,0.05)]">
        <div className="flex items-center justify-between border-b border-[#E8CEB7] pb-3">
          <div>
            <h1 className="font-serif-display text-2xl font-semibold">
              Ask{" "}
              <span className="italic text-[var(--accent-lavender)]">
                Buddie
              </span>
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Grounded in {coarseCity}&apos;s latest AQI · Zero medical advice
            </p>
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClearHistory}
              className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-surface-muted)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-terracotta)]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-3 overflow-y-auto py-4">
          {messages.length === 0 && (
            <div className="rounded-2xl bg-[var(--bg-surface-muted)] p-4 text-xs text-[var(--text-secondary)]">
              <p className="font-semibold text-[var(--text-primary)]">
                Hey {displayName}! Ask me anything about navigating{" "}
                {coarseCity}&apos;s air today.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-[var(--accent-lavender)] shadow-2xs hover:bg-[var(--accent-lavender-soft)]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === "user" ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "rounded-br-sm bg-[var(--accent-lavender)] text-white shadow-2xs"
                    : "rounded-bl-sm border border-[#E8CEB7]/80 bg-[#F4E5D5]/80 text-[var(--text-primary)] shadow-2xs"
                }`}
              >
                {msg.content}
              </div>

              {msg.disclaimer_needed && (
                <p className="mt-1.5 flex items-center gap-1 text-[11px] text-[var(--accent-terracotta)]">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Lifestyle guidance only—please consult a doctor for symptoms.
                </p>
              )}

              {msg.role === "assistant" && msg.suggested_actions.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {msg.suggested_actions.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => void sendMessage(chip)}
                      className="rounded-full bg-[var(--accent-lavender-soft)] px-3 py-1 text-[11px] font-medium text-[var(--accent-lavender)] hover:opacity-90"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Buddie is typing...</span>
            </div>
          )}
        </div>

        {error && (
          <p className="mb-2 text-xs text-[var(--accent-terracotta)]">
            {error}
          </p>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="flex items-center gap-2 pt-2"
        >
          <input
            type="text"
            maxLength={400}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask in English or Hinglish..."
            className="min-w-0 flex-1 rounded-full border border-[#DDD0C2] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm outline-none focus:border-[var(--accent-lavender)]"
          />
          <button
            type="submit"
            disabled={sending}
            aria-label="Send message"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-lavender)] text-white transition hover:opacity-90 disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </AppShell>
  );
}
