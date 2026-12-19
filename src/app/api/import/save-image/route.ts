import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { safeFetch } from "@/lib/ssrf";
import { sanitizeSvg } from "@/lib/sanitize-svg";

const schema = z.object({
  imageUrl: z.string().url(),
  boardId: z.string().uuid().nullable().optional(),
  sourceType: z.enum(["url", "arena", "unsplash", "pinterest"]).default("url"),
  sourceUrl: z.string().url().optional(),
  attribution: z
    .object({
      author: z.string().optional(),
      authorUrl: z.string().optional(),
      sourceName: z.string().optional(),
      sourceUrl: z.string().optional(),
      license: z.string().optional(),
    })
    .optional(),
});

const EXT_MAP: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
  "image/avif": "avif",
};

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid image import payload." }, { status: 400 });
  }

  try {
    const { response, finalUrl, buffer: rawBuffer } = await safeFetch(parsed.data.imageUrl, {
      maxBytes: 15 * 1024 * 1024,
      timeoutMs: 10000,
    });

    const rawMime = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (!rawMime.startsWith("image/")) {
      return NextResponse.json(
        { error: "Target URL did not return a valid image." },
        { status: 400 }
      );
    }

    const mimeType = EXT_MAP[rawMime] ? rawMime : "image/jpeg";
    const ext = EXT_MAP[mimeType] || "jpg";
    const buffer =
      mimeType === "image/svg+xml"
        ? Buffer.from(sanitizeSvg(rawBuffer.toString("utf8")), "utf8")
        : rawBuffer;

    let workspaceId: string | null = null;
    if (parsed.data.boardId) {
      const { data: b } = await supabase
        .from("boards")
        .select("workspace_id")
        .eq("id", parsed.data.boardId)
        .maybeSingle();
      workspaceId = b?.workspace_id ?? null;
    }
    if (!workspaceId) {
      const { data: ws } = await supabase
        .from("workspaces")
        .select("id")
        .eq("owner_id", user.id)
        .limit(1)
        .maybeSingle();
      workspaceId = ws?.id ?? null;
    }
    if (!workspaceId) {
      return NextResponse.json({ error: "No workspace found." }, { status: 400 });
    }

    const storagePath = `${user.id}/${parsed.data.boardId || "imports"}/${Date.now()}-${parsed.data.sourceType}.${ext}`;
    const { error: uploadErr } = await supabase.storage
      .from("ag-assets")
      .upload(storagePath, buffer, {
        contentType: mimeType,
        upsert: false,
        cacheControl: "31536000",
      });

    if (uploadErr) {
      return NextResponse.json({ error: uploadErr.message }, { status: 500 });
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("ag-assets").getPublicUrl(storagePath);

    const { data: asset } = await supabase
      .from("assets")
      .insert({
        workspace_id: workspaceId,
        board_id: parsed.data.boardId ?? null,
        storage_path: storagePath,
        public_url: publicUrl,
        mime_type: mimeType,
        size_bytes: buffer.byteLength,
        source_type: parsed.data.sourceType,
        source_url: parsed.data.sourceUrl || finalUrl,
        attribution_json: parsed.data.attribution || {},
        created_by: user.id,
      })
      .select("*")
      .single();

    return NextResponse.json({ asset, publicUrl }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Image import failed." },
      { status: 400 }
    );
  }
}
