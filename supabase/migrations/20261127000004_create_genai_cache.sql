-- Milestone 3: GenAI plan cache, per-user rate limits, and chat_messages table

CREATE TABLE IF NOT EXISTS public.daily_plan_cache (
  cache_key text PRIMARY KEY,
  plan_json jsonb NOT NULL,
  source text NOT NULL CHECK (source IN ('gemini', 'groq', 'fallback')),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);

ALTER TABLE public.daily_plan_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "daily_plan_cache_select_authenticated"
  ON public.daily_plan_cache FOR SELECT
  TO authenticated
  USING (true);

-- Rate limiting table (service_role only)
CREATE TABLE IF NOT EXISTS public.ai_rate_limits (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  window_start timestamptz NOT NULL DEFAULT now(),
  request_count integer NOT NULL DEFAULT 0
);

ALTER TABLE public.ai_rate_limits ENABLE ROW LEVEL SECURITY;

-- Persistent Ask Buddie chat history
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL,
  suggested_actions jsonb NOT NULL DEFAULT '[]'::jsonb,
  disclaimer_needed boolean NOT NULL DEFAULT false,
  coarse_city text,
  source text CHECK (source IN ('gemini', 'groq', 'fallback')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_user_created
  ON public.chat_messages (user_id, created_at DESC);

ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "chat_messages_select_own"
  ON public.chat_messages FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "chat_messages_delete_own"
  ON public.chat_messages FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
-- Inserts are handled by genai-companion using service_role after Zod validation.
