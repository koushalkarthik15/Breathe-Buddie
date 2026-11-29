import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";

export default function PrivacyPolicyPage() {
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
          <Shield className="h-4 w-4" />
          <span>Privacy Policy</span>
        </div>

        <h1 className="font-serif-display mt-2 text-3xl font-semibold">
          How BreatheBuddie Protects Your Privacy
        </h1>
        <p className="mt-2 text-xs text-[var(--text-secondary)]">
          Last updated: November 28, 2026
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-[var(--text-primary)]">
          <section>
            <h2 className="font-semibold">1. Location Privacy</h2>
            <p className="mt-1 text-[var(--text-secondary)]">
              BreatheBuddie never stores raw GPS coordinates on your profile,
              quests, or leaderboards. If you choose &ldquo;Use My
              Location&rdquo;, coordinates are sent transiently to resolve your
              nearest monitoring station and only a coarse city or locality
              label (e.g., &ldquo;Delhi&rdquo;) is saved.
            </p>
          </section>

          <section>
            <h2 className="font-semibold">2. Account &amp; Social Data</h2>
            <p className="mt-1 text-[var(--text-secondary)]">
              We store your email (for authentication), chosen username,
              display name, lifestyle preferences, quest completions, XP,
              streaks, and chat messages with Buddie. Username search and
              leaderboards never expose your email address, and you can opt out
              of the Global Leaderboard at any time in{" "}
              <Link
                href="/settings"
                className="font-medium text-[var(--accent-lavender)] hover:underline"
              >
                Settings
              </Link>
              .
            </p>
          </section>

          <section>
            <h2 className="font-semibold">3. Self-Service Data Deletion</h2>
            <p className="mt-1 text-[var(--text-secondary)]">
              You can permanently delete your account and all associated data
              (profile, quests, XP ledger, streaks, friendships, and chat
              history) from{" "}
              <Link
                href="/settings"
                className="font-medium text-[var(--accent-lavender)] hover:underline"
              >
                Settings → Danger Zone
              </Link>
              .
            </p>
          </section>
        </div>
      </article>
    </main>
  );
}
