import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import DashboardClient from "@/components/dashboard/DashboardClient";
import type { Board } from "@/types/ag";

export default async function HomePage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id, name")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  const { data: boards } = await supabase
    .from("boards")
    .select(
      "id, workspace_id, parent_board_id, title, slug, template_type, is_public, share_mode, share_permission, share_expires_at, settings_json, created_by, created_at, updated_at"
    )
    .order("updated_at", { ascending: false });

  return (
    <DashboardClient
      workspaceName={workspace?.name || "Personal Studio"}
      userEmail={user.email || ""}
      initialBoards={(boards as Board[]) ?? []}
    />
  );
}
