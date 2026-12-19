import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { decryptJson } from "@/lib/crypto";

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!process.env.PINTEREST_CLIENT_ID || !process.env.PINTEREST_CLIENT_SECRET) {
    return NextResponse.json({ configured: false, boards: [] });
  }

  const { data: integration } = await supabase
    .from("integrations")
    .select("encrypted_tokens_json")
    .eq("user_id", user.id)
    .eq("provider", "pinterest")
    .maybeSingle();

  if (!integration) {
    return NextResponse.json({ configured: true, connected: false, boards: [] });
  }

  try {
    const tokens = decryptJson<{ access_token: string }>(integration.encrypted_tokens_json);
    const res = await fetch("https://api.pinterest.com/v5/boards?page_size=25", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!res.ok) {
      return NextResponse.json(
        { error: "Pinterest session expired. Please reconnect." },
        { status: res.status }
      );
    }
    const data = await res.json();
    return NextResponse.json({
      configured: true,
      connected: true,
      boards: data.items || [],
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load Pinterest boards." },
      { status: 500 }
    );
  }
}
