import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authenticateApiRequest } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { uniqueSlug } from "@/lib/slug";

const createSchema = z.object({
  title: z.string().min(1).max(120),
  templateType: z.string().default("brand-mood-board"),
});

export async function GET(req: NextRequest) {
  const userId = await authenticateApiRequest(req);
  if (!userId) {
    return NextResponse.json({ error: "Invalid or missing Bearer token." }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: boards, error } = await admin
    .from("boards")
    .select("id, title, slug, template_type, is_public, share_mode, updated_at, created_at")
    .eq("created_by", userId)
    .order("updated_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ boards: boards ?? [] });
}

export async function POST(req: NextRequest) {
  const userId = await authenticateApiRequest(req);
  if (!userId) {
    return NextResponse.json({ error: "Invalid or missing Bearer token." }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: ws } = await admin
    .from("workspaces")
    .select("id")
    .eq("owner_id", userId)
    .limit(1)
    .maybeSingle();

  if (!ws) {
    return NextResponse.json({ error: "Workspace not found for token owner." }, { status: 404 });
  }

  const { data: board, error } = await admin
    .from("boards")
    .insert({
      workspace_id: ws.id,
      title: parsed.data.title.trim(),
      slug: uniqueSlug(parsed.data.title),
      template_type: parsed.data.templateType,
      is_public: false,
      created_by: userId,
    })
    .select("id, title, slug, template_type, is_public, updated_at, created_at")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ board }, { status: 201 });
}
