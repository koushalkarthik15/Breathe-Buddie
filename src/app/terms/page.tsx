import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";

export default function TermsOfServicePage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-lavender)] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to BreatheBuddie
      </Link>

      <article className="mt-6 rounded-2xl border border-[#E5D8CA] bg-[var(--bg-card)] p-8 shadow-sm backdrop-blur-md">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--accent-lavender)]">
          <FileText className="h-4 w-4" />
          <span>Terms of Service</span>
        </div>

        <h1 className="font-serif-display mt-2 text-3xl font-semibold">
          BreatheBuddie Terms of Service
        </h1>
        <p className="mt-2 text-xs text-[var(--text-secondary)]">
          Last updated: November 28, 2026
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-[var(--text-primary)]">
          <section>
            <h2 className="font-semibold">1. Lifestyle Guidance, Not Medical Advice</h2>
            <p className="mt-1 text-[var(--text-secondary)]">
              BreatheBuddie provides air-quality awareness, daily lifestyle
              routines, and conversational guidance for informational purposes
              only. It is not a medical device and does not diagnose, treat, or
              prevent any health condition. Consult a qualified healthcare
              professional if you experience respiratory symptoms.
            </p>
          </section>

          <section>
            <h2 className="font-semibold">2. Environmental Data &amp; Attribution</h2>
            <p className="mt-1 text-[var(--text-secondary)]">
              Air-quality readings are sourced from third-party environmental
              providers (such as the World Air Quality Index Project /
              originating EPAs, Open-Meteo / CAMS, or Google Air Quality API)
              and displayed with provider attribution. Readings may experience
              temporary delays or station outages.
            </p>
          </section>

          <section>
            <h2 className="font-semibold">3. Community &amp; Fair Play</h2>
            <p className="mt-1 text-[var(--text-secondary)]">
              Please use respectful usernames and interact responsibly with
              friends. You may block or remove any user from the Friends page at
              any time.
            </p>
          </section>
        </div>
      </article>
    </main>
  );
}
