import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { decryptJson } from "@/lib/crypto";

export async function GET(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const boardId = new URL(req.url).searchParams.get("boardId");
  if (!boardId) {
    return NextResponse.json({ error: "boardId is required." }, { status: 400 });
  }

  const { data: integration } = await supabase
    .from("integrations")
    .select("encrypted_tokens_json")
    .eq("user_id", user.id)
    .eq("provider", "pinterest")
    .maybeSingle();

  if (!integration) {
    return NextResponse.json({ error: "Pinterest is not connected." }, { status: 401 });
  }

  const tokens = decryptJson<{ access_token: string }>(integration.encrypted_tokens_json);
  const res = await fetch(
    `https://api.pinterest.com/v5/boards/${encodeURIComponent(boardId)}/pins?page_size=25`,
    { headers: { Authorization: `Bearer ${tokens.access_token}` } }
  );

  if (!res.ok) {
    return NextResponse.json(
      { error: `Pinterest returned HTTP ${res.status}.` },
      { status: res.status }
    );
  }

  const data = await res.json();
  const items = (data.items || []).map(
    (pin: {
      id: string;
      title?: string;
      description?: string;
      link?: string;
      media?: { images?: Record<string, { url: string }> };
    }) => {
      const imgs = pin.media?.images || {};
      const best = imgs["1200x"] || imgs["600x"] || imgs["400x300"] || Object.values(imgs)[0];
      return {
        id: pin.id,
        title: pin.title || pin.description || "Pinterest Pin",
        imageUrl: best?.url || null,
        thumbUrl: (imgs["400x300"] || best)?.url || null,
        sourceUrl: pin.link || `https://www.pinterest.com/pin/${pin.id}/`,
      };
    }
  );

  return NextResponse.json({ items });
}
