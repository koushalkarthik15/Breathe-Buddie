# BreatheBuddie

> **Your city is cooking. Let's not get cooked.**

BreatheBuddie is a GenAI-powered urban air-quality companion that turns live AQI readings into personalized daily routines, Hinglish conversational guidance, clean-air quests, and friendly squad competition.

---

## Key Features

- **Live Air Quality & Dual Scales**: Real-time station readings via WAQI with Open-Meteo fallback, supporting **India NAQI** (default) and **US EPA AQI** with provider attribution.
- **Personalized Daily Companion**: Tailored 4-action daily plans and **Ask Buddie** chat grounded in your city's current air quality and lifestyle preferences.
- **Quests, XP & Impact Tracking**: Daily clean-air quests, streaks, achievement badges, and transparent monthly $\text{CO}_2\text{e}$ savings.
- **Friends & Weekly Leaderboards**: Username-based friend requests, privacy-first global opt-in, and live weekly XP leaderboards.
- **Privacy & Account Controls**: Coarse city labels only (no stored GPS coordinates), `/privacy` and `/terms` pages, and self-service account deletion in `/settings`.

---

## Tech Stack

- **Frontend**: Next.js (App Router, TypeScript), Tailwind CSS v4
- **Backend**: Supabase (PostgreSQL, Row Level Security, Auth, Deno Edge Functions, Realtime)
- **GenAI**: Google Gemini API with Groq fallback and Zod schema validation
- **Observability & Testing**: Sentry, Vitest, Playwright, GitHub Actions

---

## Prerequisites

- **Node.js** 22+ and **npm**
- **Supabase CLI** (`npx supabase`) and a Supabase project (local or hosted)
- API tokens for **WAQI**, **Google Gemini**, and **Groq** (see [`.env.example`](.env.example))

---

## Quick Start

1. **Clone the repository and install dependencies**:
   ```bash
   git clone https://github.com/koushalkarthik15/Breathe-Buddie.git
   cd Breathe-Buddie
   npm install
   ```

2. **Configure environment variables**:
   Copy [`.env.example`](.env.example) to `.env.local` and add your Supabase, WAQI, Gemini, and Groq keys.

3. **Push database migrations and deploy Edge Functions**:
   ```bash
   npx supabase db push
   npx supabase functions deploy aqi-fetch --no-verify-jwt
   npx supabase functions deploy genai-companion --no-verify-jwt
   npx supabase functions deploy delete-account --no-verify-jwt
   ```

4. **Start the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Common Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the local Next.js development server |
| `npm run build` | Create an optimized production build |
| `npm run start` | Serve the production build locally |
| `npm run lint` | Run ESLint checks |
| `npm run typecheck` | Run TypeScript type checking |
| `npm test` | Run Vitest unit tests |
| `npm run test:e2e` | Run Playwright end-to-end tests |

---

## Project Structure

- `src/app/` — App Router pages (`/`, `/quests`, `/chat`, `/friends`, `/impact`, `/settings`, `/privacy`, `/terms`, auth & onboarding)
- `src/components/` — UI shell and dashboard/feature components
- `src/lib/` — Deterministic AQI normalization, $\text{CO}_2\text{e}$ impact math, leaderboard helpers, Zod schemas, and Supabase clients
- `supabase/migrations/` — PostgreSQL schema, RLS policies, and `SECURITY DEFINER` RPCs
- `supabase/functions/` — Deno Edge Functions (`aqi-fetch`, `genai-companion`, `delete-account`)
- `e2e/` — Playwright responsive and smoke tests

---

## Documentation

For detailed architecture, security, and design specifications, see:

- [Agent & Engineering Rules](agents/AGENT_RULES.md)
- [Product Brief](docs/01-PRODUCT-BRIEF.md) & [Requirements](docs/02-REQUIREMENTS.md)
- [UI/UX Specification](docs/04-UI-UX-SPECIFICATION.md)
- [System Architecture](docs/05-SYSTEM-ARCHITECTURE.md) & [Data Models & API](docs/07-DATA-MODELS-AND-API.md)
- [Implementation Roadmap](docs/08-IMPLEMENTATION-ROADMAP.md) & [Testing Strategy](docs/09-TESTING-STRATEGY.md)
- [Security & Privacy](docs/security-and-privacy/SECURITY-AND-PRIVACY.md) & [ADRs](docs/decisions/README.md)

---

## Project Status

**Hackathon MVP & Production Hardening Complete (Milestones 0–6)** — ready for verification, deployment, and the [Commercial Readiness Gate](docs/08-IMPLEMENTATION-ROADMAP.md#2-commercial-readiness-gate-post-hackathon--production).
