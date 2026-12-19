import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authenticateApiRequest } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";

const blockSchema = z.object({
  type: z.enum([
    "image",
    "swatch",
    "note",
    "typography",
    "logo_tester",
    "brief",
    "subboard",
    "frame",
    "column",
    "todo",
    "table",
    "link",
    "comment",
    "file",
    "drawing",
  ]),
  x: z.number().default(120),
  y: z.number().default(120),
  width: z.number().default(260),
  height: z.number().default(200),
  is_unsorted: z.boolean().default(false),
  content_json: z.record(z.unknown()).default({}),
  style_json: z.record(z.unknown()).default({}),
});

async function canAccessBoard(boardId: string, userId: string): Promise<boolean> {
  const admin = createAdminClient();
  const { data: board } = await admin
    .from("boards")
    .select("id, created_by")
    .eq("id", boardId)
    .maybeSingle();
  if (!board) return false;
  if (board.created_by === userId) return true;

  const { data: member } = await admin
    .from("board_members")
    .select("role")
    .eq("board_id", boardId)
    .eq("user_id", userId)
    .maybeSingle();
  return member?.role === "owner" || member?.role === "editor";
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const userId = await authenticateApiRequest(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await canAccessBoard(id, userId))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = createAdminClient();
  const { data: blocks, error } = await admin
    .from("blocks")
    .select("*")
    .eq("board_id", id)
    .eq("is_deleted", false)
    .order("z_index", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ blocks: blocks ?? [] });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const userId = await authenticateApiRequest(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await canAccessBoard(id, userId))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = blockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid block payload." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: block, error } = await admin
    .from("blocks")
    .insert({
      board_id: id,
      ...parsed.data,
      created_by: userId,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ block }, { status: 201 });
}
