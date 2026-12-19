import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { hashPasscode } from "@/lib/crypto";
import { isValidSlug, slugify } from "@/lib/slug";

const patchBoardSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  slug: z.string().min(3).max(64).optional(),
  is_public: z.boolean().optional(),
  share_mode: z.enum(["full", "frames_only"]).optional(),
  share_permission: z.enum(["view", "comment", "edit"]).optional(),
  share_passcode: z.string().max(128).nullable().optional(),
  share_expires_at: z.string().nullable().optional(),
  settings_json: z
    .object({
      dotGrid: z.boolean().optional(),
      snapToGrid: z.boolean().optional(),
      lockLayout: z.boolean().optional(),
      hidePrivateFrames: z.boolean().optional(),
    })
    .optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = patchBoardSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid update payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.title !== undefined) updates.title = parsed.data.title.trim();
  if (parsed.data.is_public !== undefined) updates.is_public = parsed.data.is_public;
  if (parsed.data.share_mode !== undefined) updates.share_mode = parsed.data.share_mode;
  if (parsed.data.share_permission !== undefined) {
    updates.share_permission = parsed.data.share_permission;
  }
  if (parsed.data.share_expires_at !== undefined) {
    updates.share_expires_at = parsed.data.share_expires_at || null;
  }

  if (parsed.data.slug !== undefined) {
    const clean = slugify(parsed.data.slug);
    if (!isValidSlug(clean)) {
      return NextResponse.json(
        { error: "Slug must be 3-64 lowercase alphanumeric characters or hyphens." },
        { status: 400 }
      );
    }
    updates.slug = clean;
  }

  if (parsed.data.share_passcode !== undefined) {
    if (parsed.data.share_passcode === null || parsed.data.share_passcode.trim() === "") {
      updates.share_passcode_hash = null;
    } else {
      updates.share_passcode_hash = hashPasscode(parsed.data.share_passcode.trim());
    }
  }

  if (parsed.data.settings_json !== undefined) {
    const { data: existing } = await supabase
      .from("boards")
      .select("settings_json")
      .eq("id", id)
      .single();
    updates.settings_json = {
      ...(existing?.settings_json || {}),
      ...parsed.data.settings_json,
    };
  }

  const { data: board, error } = await supabase
    .from("boards")
    .update(updates)
    .eq("id", id)
    .select(
      "id, workspace_id, parent_board_id, title, slug, template_type, is_public, share_mode, share_permission, share_passcode_hash, share_expires_at, settings_json, created_by, created_at, updated_at"
    )
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "That custom slug is already taken." }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const has_passcode = Boolean(board.share_passcode_hash);
  const { share_passcode_hash: _hidden, ...safeBoard } = board;
  void _hidden;
  return NextResponse.json({ board: { ...safeBoard, has_passcode } });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error } = await supabase.from("boards").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ deleted: true });
}
