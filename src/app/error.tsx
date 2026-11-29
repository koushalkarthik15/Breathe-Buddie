"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import { AlertCircle, RotateCcw } from "lucide-react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
      <div className="rounded-2xl border border-[#E5D8CA] bg-[var(--bg-card)] p-8 shadow-sm backdrop-blur-md">
        <AlertCircle className="mx-auto h-8 w-8 text-[var(--accent-terracotta)]" />
        <h1 className="font-serif-display mt-3 text-2xl font-semibold">
          Thoda glitch aa gaya.
        </h1>
        <p className="mt-2 text-xs text-[var(--text-secondary)]">
          Something unexpected happened while loading this view. Your data is
          safe.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--accent-lavender)] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-95"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Try again
        </button>
      </div>
    </main>
  );
}
