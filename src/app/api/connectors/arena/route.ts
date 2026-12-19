import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

interface ArenaBlock {
  id: number;
  title: string | null;
  class: string;
  description?: string | null;
  content?: string | null;
  source?: { url?: string } | null;
  image?: {
    display?: { url?: string };
    square?: { url?: string };
    original?: { url?: string };
  } | null;
  user?: { full_name?: string; slug?: string } | null;
}

function parseArenaChannelSlug(input: string): string | null {
  const trimmed = input.trim();
  const match = trimmed.match(/are\.na\/[^/]+\/([^/?#]+)/i);
  if (match?.[1]) return match[1];
  return null;
}

export async function GET(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const q = (new URL(req.url).searchParams.get("q") || "").trim();
  if (!q) {
    return NextResponse.json({ items: [], configured: true });
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (process.env.ARENA_ACCESS_TOKEN) {
    headers.Authorization = `Bearer ${process.env.ARENA_ACCESS_TOKEN}`;
  }

  try {
    const channelSlug = parseArenaChannelSlug(q);
    let blocks: ArenaBlock[] = [];
    let channelTitle: string | undefined;

    if (channelSlug) {
      const res = await fetch(
        `https://api.are.na/v2/channels/${encodeURIComponent(channelSlug)}/contents?per=24`,
        { headers, next: { revalidate: 60 } }
      );
      if (!res.ok) {
        return NextResponse.json(
          { error: `Are.na returned HTTP ${res.status} for channel "${channelSlug}".` },
          { status: res.status }
        );
      }
      const data = await res.json();
      blocks = data.contents || [];
      channelTitle = channelSlug;
    } else {
      const res = await fetch(
        `https://api.are.na/v2/search/blocks?q=${encodeURIComponent(q)}&per=24`,
        { headers, next: { revalidate: 60 } }
      );
      if (!res.ok) {
        return NextResponse.json(
          { error: `Are.na search returned HTTP ${res.status}.` },
          { status: res.status }
        );
      }
      const data = await res.json();
      blocks = data.blocks || [];
    }

    const items = blocks
      .filter((b) => b.class === "Image" || b.class === "Text" || b.class === "Link")
      .map((b) => ({
        id: String(b.id),
        kind: b.class.toLowerCase(),
        title: b.title || (b.content ? b.content.slice(0, 60) : `Are.na Block ${b.id}`),
        description: b.description || b.content || "",
        imageUrl: b.image?.original?.url || b.image?.display?.url || null,
        thumbUrl: b.image?.square?.url || b.image?.display?.url || null,
        sourceUrl: b.source?.url || `https://www.are.na/block/${b.id}`,
        author: b.user?.full_name || "Are.na",
        authorUrl: b.user?.slug ? `https://www.are.na/${b.user.slug}` : "https://www.are.na",
      }));

    return NextResponse.json({ items, channelTitle, configured: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Are.na request failed." },
      { status: 500 }
    );
  }
}
