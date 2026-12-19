import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const configured = Boolean(
    process.env.PINTEREST_CLIENT_ID && process.env.PINTEREST_CLIENT_SECRET
  );
  if (!configured) {
    return NextResponse.json({ configured: false, connected: false });
  }

  const { data } = await supabase
    .from("integrations")
    .select("id, expires_at")
    .eq("user_id", user.id)
    .eq("provider", "pinterest")
    .maybeSingle();

  return NextResponse.json({
    configured: true,
    connected: Boolean(data),
    expiresAt: data?.expires_at ?? null,
  });
}
