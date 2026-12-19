import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { sanitizeSvg } from "@/lib/sanitize-svg";

const IMAGE_MAX_BYTES = 15 * 1024 * 1024; // 15 MB strict max per image
const FILE_MAX_BYTES = 25 * 1024 * 1024; // 25 MB max for general files

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "image/avif",
]);

const ALLOWED_FILE_TYPES = new Set([
  ...ALLOWED_IMAGE_TYPES,
  "application/pdf",
  "application/zip",
  "text/plain",
  "text/csv",
  "application/json",
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "font/woff",
  "font/woff2",
  "font/ttf",
  "font/otf",
]);

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get("file");
  const boardId = (formData.get("boardId") as string | null) || null;
  const sourceType = (formData.get("sourceType") as string | null) || "upload";

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }

  const mimeType = file.type || "application/octet-stream";
  const isImage = ALLOWED_IMAGE_TYPES.has(mimeType);

  if (!ALLOWED_FILE_TYPES.has(mimeType)) {
    return NextResponse.json(
      { error: `Unsupported file type: ${mimeType}` },
      { status: 400 }
    );
  }

  if (isImage && file.size > IMAGE_MAX_BYTES) {
    return NextResponse.json(
      { error: "Image exceeds the 15 MB maximum upload size." },
      { status: 413 }
    );
  }

  if (file.size > FILE_MAX_BYTES) {
    return NextResponse.json(
      { error: "File exceeds the 25 MB maximum upload size." },
      { status: 413 }
    );
  }

  // Lookup workspace ID
  let workspaceId: string | null = null;
  if (boardId) {
    const { data: b } = await supabase
      .from("boards")
      .select("workspace_id")
      .eq("id", boardId)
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
    return NextResponse.json({ error: "No workspace found for upload." }, { status: 400 });
  }

  let buffer: Buffer = Buffer.from(await file.arrayBuffer());
  if (mimeType === "image/svg+xml") {
    const sanitized = sanitizeSvg(buffer.toString("utf8"));
    buffer = Buffer.from(sanitized, "utf8");
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
  const storagePath = `${user.id}/${boardId || "general"}/${Date.now()}-${safeName}`;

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

  const normalizedSource = ["upload", "paste", "url", "arena", "unsplash", "pinterest"].includes(
    sourceType
  )
    ? sourceType
    : "upload";

  const { data: asset, error: assetErr } = await supabase
    .from("assets")
    .insert({
      workspace_id: workspaceId,
      board_id: boardId,
      storage_path: storagePath,
      public_url: publicUrl,
      mime_type: mimeType,
      size_bytes: buffer.byteLength,
      source_type: normalizedSource,
      created_by: user.id,
    })
    .select("*")
    .single();

  if (assetErr) {
    return NextResponse.json({ publicUrl, asset: null, warning: assetErr.message }, { status: 201 });
  }

  return NextResponse.json({ asset, publicUrl }, { status: 201 });
}
