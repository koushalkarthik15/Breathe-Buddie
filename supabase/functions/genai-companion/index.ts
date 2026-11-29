import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { z } from "npm:zod@3.24.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const RequestSchema = z.object({
  mode: z.enum(["daily_plan", "chat"]),
  coarse_city: z.string().trim().min(1).max(80).default("Delhi"),
  message: z.string().trim().min(1).max(400).optional(),
  scale: z.enum(["NAQI", "US_AQI"]).optional(),
});

const ActionIconKeySchema = z.enum([
  "window",
  "workout",
  "metro",
  "plant",
  "mask",
  "water",
]);

const DailyPlanSchema = z.object({
  headline_tip: z.string().min(10).max(140),
  actions: z
    .array(
      z.object({
        id: z.string(),
        title: z.string().min(4).max(48),
        icon_key: ActionIconKeySchema,
        detail: z.string().min(10).max(180),
      }),
    )
    .length(4),
});

const ChatReplySchema = z.object({
  reply: z.string().min(5).max(500),
  suggested_actions: z.array(z.string().max(40)).max(2),
  disclaimer_needed: z.boolean(),
});

export function getFallbackPlan(band: string) {
  const b = band.toLowerCase();
  if (b === "good" || b === "satisfactory") {
    return {
      headline_tip:
        "Air looks decent today! Solid window to air out your room and get some steps in.",
      actions: [
        {
          id: "vent",
          title: "Cross-ventilate room",
          icon_key: "window",
          detail: "Open windows for 20 mins this morning for fresh airflow.",
        },
        {
          id: "walk",
          title: "Take an outdoor walk",
          icon_key: "workout",
          detail: "Great conditions for a brisk 30-min walk or light run.",
        },
        {
          id: "metro",
          title: "Keep commute green",
          icon_key: "metro",
          detail: "Stick to metro or walking to keep your CO2 footprint low.",
        },
        {
          id: "water",
          title: "Stay hydrated",
          icon_key: "water",
          detail: "Keep a reusable bottle handy through your workday.",
        },
      ],
    };
  }
  if (b === "moderate" || b === "sensitive") {
    return {
      headline_tip:
        "Halka haze hai bahar—keep intense sprints indoors and take the metro if you can.",
      actions: [
        {
          id: "window",
          title: "Limit peak-hour airing",
          icon_key: "window",
          detail: "Ventilate briefly mid-afternoon when traffic haze dips.",
        },
        {
          id: "workout",
          title: "Mix indoor & light outdoor",
          icon_key: "workout",
          detail: "Swap heavy outdoor cardio for indoor strength or yoga.",
        },
        {
          id: "metro",
          title: "Prefer metro over car",
          icon_key: "metro",
          detail: "Skip traffic jams and cut personal tailpipe emissions.",
        },
        {
          id: "plant",
          title: "Mist indoor plants",
          icon_key: "plant",
          detail: "Wipe dust off indoor leaves so your space feels fresher.",
        },
      ],
    };
  }
  return {
    headline_tip:
      "Keep windows closed, try indoor workouts and avoid unnecessary travel.",
    actions: [
      {
        id: "window",
        title: "Keep windows closed today",
        icon_key: "window",
        detail: "Seal drafts during morning and evening smog spikes.",
      },
      {
        id: "workout",
        title: "Try an indoor workout",
        icon_key: "workout",
        detail: "Do bodyweight, mobility, or treadmill sessions indoors.",
      },
      {
        id: "metro",
        title: "Prefer metro over car",
        icon_key: "metro",
        detail: "Enclosed metro rides reduce road-dust exposure and CO2.",
      },
      {
        id: "plant",
        title: "Add indoor plants",
        icon_key: "plant",
        detail: "Keep a damp cloth wipe-down routine and greenery indoors.",
      },
    ],
  };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error("Invalid JSON output from model");
  }
}

async function callGeminiJson(
  systemPrompt: string,
  userPrompt: string,
  apiKey: string,
): Promise<unknown> {
  const configured = Deno.env.get("GEMINI_MODEL");
  const models = configured
    ? [configured]
    : ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-3.8-flash"];

  let lastErr: Error | null = null;
  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const res = await fetchWithTimeout(
      url,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.5,
            maxOutputTokens: 600,
          },
        }),
      },
      6000,
    );

    if (res.status === 404 || res.status === 503 || res.status === 429) {
      lastErr = new Error(`Gemini HTTP ${res.status} for ${model}`);
      continue;
    }
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 160)}`);
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("Empty Gemini response");
    return extractJsonObject(text);
  }

  throw lastErr ?? new Error("Gemini models unavailable");
}

async function resolveGroqFallbackModel(apiKey: string): Promise<string | null> {
  try {
    const res = await fetchWithTimeout(
      "https://api.groq.com/openai/v1/models",
      {
        method: "GET",
        headers: { Authorization: `Bearer ${apiKey}` },
      },
      3000,
    );
    if (!res.ok) return null;
    const json = await res.json();
    const ids: string[] = Array.isArray(json?.data)
      ? json.data
          .map((m: { id?: string }) => m.id)
          .filter((id: unknown): id is string => typeof id === "string")
      : [];
    return (
      ids.find(
        (id) =>
          !id.includes("whisper") &&
          !id.includes("guard") &&
          !id.includes("tts") &&
          !id.includes("safeguard"),
      ) ?? null
    );
  } catch {
    return null;
  }
}

async function callGroqJson(
  systemPrompt: string,
  userPrompt: string,
  apiKey: string,
): Promise<unknown> {
  const initialModel = Deno.env.get("GROQ_MODEL") ?? "openai/gpt-oss-20b";
  const attempt = async (model: string, useJsonMode: boolean) =>
    fetchWithTimeout(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          ...(useJsonMode ? { response_format: { type: "json_object" } } : {}),
          temperature: 0.5,
          max_tokens: 1024,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
      },
      5500,
    );

  let activeModel = initialModel;
  let res = await attempt(activeModel, true);
  if (res.status === 404) {
    const discovered = await resolveGroqFallbackModel(apiKey);
    if (discovered && discovered !== activeModel) {
      activeModel = discovered;
      res = await attempt(activeModel, true);
    }
  }
  if (res.status === 400) {
    res = await attempt(activeModel, false);
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Groq HTTP ${res.status}: ${errText.slice(0, 160)}`);
  }
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error("Empty Groq response");
  return extractJsonObject(text);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const publishableKey =
      Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ??
      Deno.env.get("SUPABASE_ANON_KEY") ??
      "";
    const secretKey =
      Deno.env.get("SUPABASE_SECRET_KEY") ??
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
      "";

    const authHeader = req.headers.get("Authorization") ?? "";
    const userClient = createClient(supabaseUrl, publishableKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authErr,
    } = await userClient.auth.getUser();
    if (authErr || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = RequestSchema.parse(await req.json());
    const adminClient = createClient(supabaseUrl, secretKey);

    const [{ data: profile }, { data: aqiRow }] = await Promise.all([
      adminClient
        .from("profiles")
        .select("lifestyle_json, aqi_scale_pref")
        .eq("id", user.id)
        .single(),
      adminClient
        .from("aqi_cache")
        .select("coarse_city, india_naqi, us_aqi, naqi_band, us_band, pm25_ugm3, dominant_pollutant")
        .ilike("coarse_city", body.coarse_city)
        .order("fetched_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    const lifestyle = (profile?.lifestyle_json ?? {
      commute_mode: "metro",
      workout_pref: "mixed",
      household_type: "solo",
    }) as Record<string, string>;

    const scale = body.scale ?? profile?.aqi_scale_pref ?? "NAQI";
    const aqiVal =
      scale === "US_AQI"
        ? (aqiRow?.us_aqi ?? 180)
        : (aqiRow?.india_naqi ?? 245);
    const band =
      scale === "US_AQI"
        ? (aqiRow?.us_band ?? "Unhealthy")
        : (aqiRow?.naqi_band ?? "Poor");
    const pm25 = aqiRow?.pm25_ugm3 ?? null;

    const geminiKey = Deno.env.get("GEMINI_API_KEY");
    const groqKey = Deno.env.get("GROQ_API_KEY");

    if (body.mode === "daily_plan") {
      const today = new Date().toISOString().slice(0, 10);
      const cacheKey = `${body.coarse_city.toLowerCase()}:${band.toLowerCase()}:${lifestyle.commute_mode}:${lifestyle.workout_pref}:${lifestyle.household_type}:${today}`;

      const { data: cachedPlan } = await adminClient
        .from("daily_plan_cache")
        .select("plan_json, source")
        .eq("cache_key", cacheKey)
        .gt("expires_at", new Date().toISOString())
        .maybeSingle();

      if (cachedPlan) {
        return new Response(
          JSON.stringify({
            ...(cachedPlan.plan_json as Record<string, unknown>),
            source: cachedPlan.source,
            cached: true,
          }),
          {
            status: 200,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }

      const systemPrompt = `You are BreatheBuddie, a witty Gen Z + natural Hinglish urban air-quality companion.
Return ONLY valid JSON matching: {"headline_tip": string (<=140 chars), "actions": [{"id": string, "title": string (<=48 chars), "icon_key": "window"|"workout"|"metro"|"plant"|"mask"|"water", "detail": string (<=180 chars)}] (exactly 4 items)}.
Use ONLY the provided AQI data. Never invent numbers or diagnose medical conditions.`;
      const userPrompt = `City: ${body.coarse_city}. Scale: ${scale}. AQI: ${aqiVal} (${band}). PM2.5: ${pm25 ?? "unknown"} ug/m3. Lifestyle: commute=${lifestyle.commute_mode}, workout=${lifestyle.workout_pref}, household=${lifestyle.household_type}.`;

      let plan = null;
      let source: "gemini" | "groq" | "fallback" = "fallback";

      if (geminiKey) {
        try {
          plan = DailyPlanSchema.parse(
            await callGeminiJson(systemPrompt, userPrompt, geminiKey),
          );
          source = "gemini";
        } catch (err) {
          console.warn("Gemini daily_plan failed:", err);
        }
      }

      if (!plan && groqKey) {
        try {
          plan = DailyPlanSchema.parse(
            await callGroqJson(systemPrompt, userPrompt, groqKey),
          );
          source = "groq";
        } catch (err) {
          console.warn("Groq daily_plan failed:", err);
        }
      }

      if (!plan) {
        plan = getFallbackPlan(band);
        source = "fallback";
      }

      const expiresAt = new Date(Date.now() + 6 * 3600_000).toISOString();
      await adminClient.from("daily_plan_cache").upsert({
        cache_key: cacheKey,
        plan_json: plan,
        source,
        expires_at: expiresAt,
      });

      console.info(
        JSON.stringify({
          event: "genai_daily_plan_ok",
          source,
          cached: false,
          city: body.coarse_city,
          band,
        }),
      );

      return new Response(JSON.stringify({ ...plan, source, cached: false }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Chat mode
    if (!body.message) {
      return new Response(JSON.stringify({ error: "Message is required." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Per-user hourly rate limit (20 requests/hr)
    const { data: rl } = await adminClient
      .from("ai_rate_limits")
      .select("window_start, request_count")
      .eq("user_id", user.id)
      .maybeSingle();

    const now = Date.now();
    const windowExpired =
      !rl || now - new Date(rl.window_start).getTime() > 3600_000;
    const nextCount = windowExpired ? 1 : (rl?.request_count ?? 0) + 1;

    if (!windowExpired && nextCount > 20) {
      return new Response(
        JSON.stringify({
          error: "Thoda break lete hain! Hourly chat limit reached (20/hr).",
          code: "RATE_LIMITED",
        }),
        {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    await adminClient.from("ai_rate_limits").upsert({
      user_id: user.id,
      window_start: windowExpired ? new Date().toISOString() : rl.window_start,
      request_count: nextCount,
    });

    await adminClient.from("chat_messages").insert({
      user_id: user.id,
      role: "user",
      content: body.message,
      coarse_city: body.coarse_city,
    });

    const chatSystem = `You are BreatheBuddie, a witty Gen Z + natural Hinglish urban air-quality lifestyle companion.
Return ONLY valid JSON: {"reply": string (<=500 chars), "suggested_actions": string[] (max 2 short strings <=40 chars), "disclaimer_needed": boolean}.
Verified context: City=${body.coarse_city}, ${scale}=${aqiVal} (${band}), PM2.5=${pm25 ?? "unknown"} ug/m3, commute=${lifestyle.commute_mode}, workout=${lifestyle.workout_pref}.
Never invent AQI readings. If the user asks about medical symptoms or health conditions, set disclaimer_needed=true and advise consulting a doctor.`;

    let chatReply = null;
    let source: "gemini" | "groq" | "fallback" = "fallback";

    if (geminiKey) {
      try {
        chatReply = ChatReplySchema.parse(
          await callGeminiJson(chatSystem, body.message, geminiKey),
        );
        source = "gemini";
      } catch (err) {
        console.warn("Gemini chat failed:", err);
      }
    }

    if (!chatReply && groqKey) {
      try {
        chatReply = ChatReplySchema.parse(
          await callGroqJson(chatSystem, body.message, groqKey),
        );
        source = "groq";
      } catch (err) {
        console.warn("Groq chat failed:", err);
      }
    }

    if (!chatReply) {
      chatReply = {
        reply: `${body.coarse_city} is at ${aqiVal} (${band}) right now. Keep windows shut during rush hours, pick the metro over cabs, and shift intense workouts indoors!`,
        suggested_actions: ["Indoor workout tips", "Mask guide"],
        disclaimer_needed: false,
      };
      source = "fallback";
    }

    await adminClient.from("chat_messages").insert({
      user_id: user.id,
      role: "assistant",
      content: chatReply.reply,
      suggested_actions: chatReply.suggested_actions,
      disclaimer_needed: chatReply.disclaimer_needed,
      coarse_city: body.coarse_city,
      source,
    });

    console.info(
      JSON.stringify({
        event: "genai_chat_ok",
        source,
        city: body.coarse_city,
        band,
        disclaimer_needed: chatReply.disclaimer_needed,
      }),
    );

    return new Response(JSON.stringify({ ...chatReply, source }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : "Bad request",
      }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
