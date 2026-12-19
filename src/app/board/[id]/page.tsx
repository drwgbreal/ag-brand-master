import { notFound, redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import BoardWorkspace from "@/components/canvas/BoardWorkspace";
import type { Block, BlockConnection, Board, BoardMember, BreadcrumbItem } from "@/types/ag";

export default async function BoardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=/board/${id}`);
  }

  const { data: boardRow, error } = await supabase
    .from("boards")
    .select(
      "id, workspace_id, parent_board_id, title, slug, template_type, is_public, share_mode, share_permission, share_passcode_hash, share_expires_at, settings_json, created_by, created_at, updated_at"
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !boardRow) {
    notFound();
  }

  const has_passcode = Boolean(boardRow.share_passcode_hash);
  const { share_passcode_hash: _hidden, ...safeBoard } = boardRow;
  void _hidden;
  const board = { ...safeBoard, has_passcode } as Board;

  // Build ancestor breadcrumb trail
  const breadcrumbs: BreadcrumbItem[] = [
    { id: "home", title: "Workspace", href: "/" },
  ];
  const ancestors: BreadcrumbItem[] = [];
  let cursorParentId = board.parent_board_id;
  let guard = 0;
  while (cursorParentId && guard < 6) {
    const { data: parent } = await supabase
      .from("boards")
      .select("id, title, parent_board_id")
      .eq("id", cursorParentId)
      .maybeSingle();
    if (!parent) break;
    ancestors.unshift({ id: parent.id, title: parent.title, href: `/board/${parent.id}` });
    cursorParentId = parent.parent_board_id;
    guard += 1;
  }
  breadcrumbs.push(...ancestors, { id: board.id, title: board.title, href: `/board/${board.id}` });

  const [{ data: blocks }, { data: connections }, { data: members }] = await Promise.all([
    supabase
      .from("blocks")
      .select("*")
      .eq("board_id", id)
      .order("z_index", { ascending: true }),
    supabase.from("block_connections").select("*").eq("board_id", id),
    supabase
      .from("board_members")
      .select("board_id, user_id, role, created_at, profiles(id, email, full_name, avatar_url)")
      .eq("board_id", id),
  ]);

  // Populate live card counts for nested subboard cards
  const enrichedBlocks = ((blocks as Block[]) ?? []).map((b) => ({ ...b }));
  for (const b of enrichedBlocks) {
    if (b.type === "subboard") {
      const childId = (b.content_json as { childBoardId?: string }).childBoardId;
      if (childId) {
        const { count } = await supabase
          .from("blocks")
          .select("id", { count: "exact", head: true })
          .eq("board_id", childId)
          .eq("is_deleted", false);
        b.content_json = { ...b.content_json, cardCount: count ?? 0 };
      }
    }
  }

  const myMember = (members as BoardMember[] | null)?.find((m) => m.user_id === user.id);
  const readOnly =
    board.created_by !== user.id &&
    myMember?.role !== "owner" &&
    myMember?.role !== "editor";

  return (
    <BoardWorkspace
      initialBoard={board}
      initialBlocks={enrichedBlocks}
      initialConnections={(connections as BlockConnection[]) ?? []}
      initialMembers={(members as unknown as BoardMember[]) ?? []}
      breadcrumbs={breadcrumbs}
      currentUser={{
        id: user.id,
        email: user.email || "",
        name: (user.user_metadata?.full_name as string) || user.email?.split("@")[0] || "Creator",
      }}
      readOnly={readOnly}
    />
  );
}
