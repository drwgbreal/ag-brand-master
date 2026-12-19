import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const accessKey = process.env.UNSPLASH_ACCESS_KEY;
  if (!accessKey) {
    return NextResponse.json({
      configured: false,
      items: [],
      message: "Set UNSPLASH_ACCESS_KEY in .env.local to enable Unsplash search.",
    });
  }

  const params = new URL(req.url).searchParams;
  const q = (params.get("q") || "editorial minimalism").trim();
  const orientation = params.get("orientation") || "";
  const color = params.get("color") || "";

  const apiUrl = new URL("https://api.unsplash.com/search/photos");
  apiUrl.searchParams.set("query", q);
  apiUrl.searchParams.set("per_page", "20");
  if (["landscape", "portrait", "squarish"].includes(orientation)) {
    apiUrl.searchParams.set("orientation", orientation);
  }
  if (color) {
    apiUrl.searchParams.set("color", color);
  }

  const res = await fetch(apiUrl.toString(), {
    headers: {
      Authorization: `Client-ID ${accessKey}`,
      "Accept-Version": "v1",
    },
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: `Unsplash returned HTTP ${res.status}.`, configured: true },
      { status: res.status }
    );
  }

  const data = await res.json();
  const items = (data.results || []).map(
    (p: {
      id: string;
      alt_description?: string;
      description?: string;
      urls: { regular: string; small: string; raw: string };
      links: { html: string; download_location: string };
      user: { name: string; links: { html: string } };
      color?: string;
    }) => ({
      id: p.id,
      title: p.alt_description || p.description || "Unsplash photograph",
      imageUrl: p.urls.regular,
      thumbUrl: p.urls.small,
      sourceUrl: p.links.html,
      downloadLocation: p.links.download_location,
      author: p.user.name,
      authorUrl: `${p.user.links.html}?utm_source=ag_brand_master&utm_medium=referral`,
      color: p.color,
    })
  );

  return NextResponse.json({ configured: true, items });
}

export async function POST(req: NextRequest) {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY;
  if (!accessKey) return NextResponse.json({ tracked: false });
  const body = await req.json().catch(() => ({}));
  const downloadLocation = body?.downloadLocation;
  if (
    typeof downloadLocation === "string" &&
    downloadLocation.startsWith("https://api.unsplash.com/")
  ) {
    await fetch(downloadLocation, {
      headers: { Authorization: `Client-ID ${accessKey}` },
    }).catch(() => {});
  }
  return NextResponse.json({ tracked: true });
}
