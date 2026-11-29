"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({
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
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#F5EDE4] px-6 text-[#26211F]">
        <div className="max-w-md rounded-2xl border border-[#E5D8CA] bg-[#FAF4ED] p-8 text-center shadow-sm">
          <h1 className="text-xl font-semibold">BreatheBuddie hit a snag</h1>
          <p className="mt-2 text-xs text-[#6B605B]">
            Please refresh or try again in a moment.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-5 rounded-xl bg-[#7E5CAD] px-4 py-2 text-xs font-semibold text-white"
          >
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}
