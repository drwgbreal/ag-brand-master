import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { safeFetch } from "@/lib/ssrf";

const reqSchema = z.object({
  url: z.string().url(),
});

function extractMeta(html: string, keys: string[]): string | undefined {
  for (const key of keys) {
    const escaped = key.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
    const regex1 = new RegExp(
      `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
      "i"
    );
    const regex2 = new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`,
      "i"
    );
    const match = html.match(regex1) || html.match(regex2);
    if (match?.[1]) return decodeEntities(match[1].trim());
  }
  return undefined;
}

function decodeEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = reqSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a valid http/https URL." }, { status: 400 });
  }

  try {
    const { response, finalUrl, buffer } = await safeFetch(parsed.data.url, {
      maxBytes: 2 * 1024 * 1024,
      timeoutMs: 8000,
    });

    const contentType = response.headers.get("content-type") || "";
    const parsedFinal = new URL(finalUrl);

    if (contentType.startsWith("image/")) {
      return NextResponse.json({
        url: finalUrl,
        title: parsedFinal.pathname.split("/").pop() || parsedFinal.hostname,
        description: "",
        image: finalUrl,
        siteName: parsedFinal.hostname,
        favicon: `${parsedFinal.origin}/favicon.ico`,
        isDirectImage: true,
      });
    }

    if (!contentType.includes("text/html")) {
      return NextResponse.json(
        { error: "URL did not return HTML or an image." },
        { status: 400 }
      );
    }

    const html = buffer.toString("utf8");
    const rawTitle =
      extractMeta(html, ["og:title", "twitter:title"]) ||
      html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ||
      parsedFinal.hostname;
    const description = extractMeta(html, [
      "og:description",
      "twitter:description",
      "description",
    ]);
    const rawImage = extractMeta(html, ["og:image", "twitter:image", "og:image:url"]);
    const siteName = extractMeta(html, ["og:site_name"]) || parsedFinal.hostname;

    const iconMatch = html.match(
      /<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]+href=["']([^"']+)["']/i
    );

    const resolveRel = (val?: string) => {
      if (!val) return undefined;
      try {
        return new URL(val, finalUrl).toString();
      } catch {
        return undefined;
      }
    };

    return NextResponse.json({
      url: finalUrl,
      title: decodeEntities(rawTitle).slice(0, 140),
      description: description?.slice(0, 280) || "",
      image: resolveRel(rawImage),
      siteName,
      favicon: resolveRel(iconMatch?.[1]) || `${parsedFinal.origin}/favicon.ico`,
      isDirectImage: false,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch URL." },
      { status: 400 }
    );
  }
}
