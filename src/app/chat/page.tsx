import { getAuthContext } from "@/lib/supabase/auth-context";
import { ChatClient, type ChatMessageRow } from "@/components/chat/ChatClient";

export default async function ChatPage() {
  const { supabase, user, profile } = await getAuthContext();

  const { data: history } = await supabase
    .from("chat_messages")
    .select("id, role, content, suggested_actions, disclaimer_needed, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(40);

  const initialMessages: ChatMessageRow[] = (history ?? []).map((row) => ({
    id: row.id,
    role: row.role === "user" ? "user" : "assistant",
    content: row.content,
    suggested_actions: Array.isArray(row.suggested_actions)
      ? (row.suggested_actions as string[])
      : [],
    disclaimer_needed: Boolean(row.disclaimer_needed),
    created_at: row.created_at,
  }));

  return (
    <ChatClient
      userId={user.id}
      displayName={profile.display_name ?? profile.username}
      username={profile.username}
      coarseCity={profile.coarse_city}
      aqiScalePref={profile.aqi_scale_pref === "US_AQI" ? "US_AQI" : "NAQI"}
      initialMessages={initialMessages}
    />
  );
}
