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

  const boardId = new URL(req.url).searchParams.get("boardId");
  let query = supabase
    .from("assets")
    .select(
      "id, workspace_id, board_id, storage_path, public_url, mime_type, size_bytes, source_type, source_url, attribution_json, created_by, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (boardId) {
    query = query.eq("board_id", boardId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ assets: data ?? [] });
}

export async function DELETE(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = new URL(req.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Asset id is required." }, { status: 400 });
  }

  const { data: asset, error: fetchErr } = await supabase
    .from("assets")
    .select("id, storage_path, created_by")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr || !asset) {
    return NextResponse.json({ error: "Asset not found." }, { status: 404 });
  }

  if (asset.storage_path) {
    await supabase.storage.from("ag-assets").remove([asset.storage_path]);
  }

  const { error: deleteErr } = await supabase.from("assets").delete().eq("id", id);
  if (deleteErr) {
    return NextResponse.json({ error: deleteErr.message }, { status: 400 });
  }

  return NextResponse.json({ deleted: true, id });
}
