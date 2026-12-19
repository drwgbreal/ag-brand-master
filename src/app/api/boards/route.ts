import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getTemplateById } from "@/lib/templates";
import { uniqueSlug } from "@/lib/slug";

const createBoardSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  templateType: z.string().default("brand-mood-board"),
  parentBoardId: z.string().uuid().nullable().optional(),
});

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: boards, error } = await supabase
    .from("boards")
    .select(
      "id, workspace_id, parent_board_id, title, slug, template_type, is_public, share_mode, share_permission, share_expires_at, settings_json, created_by, created_at, updated_at"
    )
    .order("updated_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ boards: boards ?? [] });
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
  const parsed = createBoardSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  // Ensure user has a default workspace
  let { data: workspace } = await supabase
    .from("workspaces")
    .select("id")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!workspace) {
    const { data: createdWs, error: wsErr } = await supabase
      .from("workspaces")
      .insert({
        name: `${user.email?.split("@")[0] || "Creative"}'s Studio`,
        owner_id: user.id,
      })
      .select("id")
      .single();
    if (wsErr || !createdWs) {
      return NextResponse.json({ error: wsErr?.message || "Failed to create workspace" }, { status: 500 });
    }
    workspace = createdWs;
  }

  const template = getTemplateById(parsed.data.templateType);
  const boardTitle = parsed.data.title?.trim() || template.name;
  const slug = uniqueSlug(boardTitle);

  const { data: board, error: boardErr } = await supabase
    .from("boards")
    .insert({
      workspace_id: workspace.id,
      parent_board_id: parsed.data.parentBoardId ?? null,
      title: boardTitle,
      slug,
      template_type: template.id,
      is_public: false,
      created_by: user.id,
    })
    .select("*")
    .single();

  if (boardErr || !board) {
    return NextResponse.json({ error: boardErr?.message || "Failed to create board" }, { status: 500 });
  }

  // Instantiate template blocks, including real child boards for any subboard blocks.
  if (!parsed.data.parentBoardId && template.blocks.length > 0) {
    const blockRows = [];
    for (const spec of template.blocks) {
      const content = { ...spec.content_json };

      if (spec.type === "subboard") {
        const subTitle = String(content.title || "Sub-board");
        const { data: childBoard } = await supabase
          .from("boards")
          .insert({
            workspace_id: workspace.id,
            parent_board_id: board.id,
            title: subTitle,
            slug: uniqueSlug(subTitle),
            template_type: "blank",
            is_public: false,
            created_by: user.id,
          })
          .select("id")
          .single();

        if (childBoard) {
          content.childBoardId = childBoard.id;
          content.cardCount = 0;
        }
      }

      blockRows.push({
        board_id: board.id,
        type: spec.type,
        x: spec.x,
        y: spec.y,
        width: spec.width,
        height: spec.height,
        z_index: spec.z_index ?? 1,
        is_unsorted: false,
        is_published: spec.is_published ?? false,
        content_json: content,
        style_json: spec.style_json ?? {},
        created_by: user.id,
      });
    }

    const { error: blocksErr } = await supabase.from("blocks").insert(blockRows);
    if (blocksErr) {
      return NextResponse.json({ board, warning: blocksErr.message }, { status: 201 });
    }
  }

  return NextResponse.json({ board }, { status: 201 });
}
