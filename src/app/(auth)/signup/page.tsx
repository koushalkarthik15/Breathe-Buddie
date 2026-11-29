"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Leaf } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { AuthCredentialsSchema } from "@/lib/validators/profile";

export default function SignUpPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const parsed = AuthCredentialsSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your details.");
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { data, error: signUpError } = await supabase.auth.signUp(
      parsed.data,
    );

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    if (data.session) {
      router.push("/onboarding");
      router.refresh();
      return;
    }

    setNotice(
      "Account created! Check your inbox to confirm your email, then sign in.",
    );
    setLoading(false);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
      <div className="rounded-2xl border border-[#E5D8CA] bg-[var(--bg-card)] p-8 shadow-sm backdrop-blur-md">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--accent-lavender)]">
          <Leaf className="h-4 w-4" />
          <span>Breathe Buddie</span>
        </div>

        <h1 className="font-serif-display mt-4 text-3xl font-semibold tracking-tight">
          Chalo,{" "}
          <span className="italic text-[var(--accent-lavender)]">
            let&apos;s breathe smarter.
          </span>
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Create your account to get personalized routines and join your squad.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1 w-full rounded-xl border border-[#DDD0C2] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent-lavender)]"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="mt-1 w-full rounded-xl border border-[#DDD0C2] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent-lavender)]"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-[#FCECE9] px-3.5 py-2.5 text-xs font-medium text-[var(--accent-terracotta)]"
            >
              {error}
            </p>
          )}

          {notice && (
            <p className="rounded-xl bg-[var(--accent-sage)] px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)]">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[var(--accent-lavender)] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-95 disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[var(--text-secondary)]">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[var(--accent-lavender)] hover:underline"
          >
            Sign in
          </Link>
        </p>

        <div className="mt-4 flex justify-center gap-4 text-[11px] text-[var(--text-secondary)]">
          <Link href="/privacy" className="hover:underline">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:underline">
            Terms of Service
          </Link>
        </div>
      </div>
    </main>
  );
}
