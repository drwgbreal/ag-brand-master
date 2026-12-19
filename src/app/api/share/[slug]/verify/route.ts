import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { signShareToken, verifyPasscode } from "@/lib/crypto";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const body = await req.json().catch(() => ({}));
  const passcode = typeof body?.passcode === "string" ? body.passcode.trim() : "";

  if (!passcode) {
    return NextResponse.json({ error: "Passcode is required." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: board } = await admin
    .from("boards")
    .select("id, slug, is_public, share_passcode_hash, share_expires_at")
    .eq("slug", slug)
    .maybeSingle();

  if (!board || !board.is_public) {
    return NextResponse.json({ error: "Shared board not found." }, { status: 404 });
  }

  if (board.share_expires_at && new Date(board.share_expires_at).getTime() < Date.now()) {
    return NextResponse.json({ error: "This share link has expired." }, { status: 410 });
  }

  if (!board.share_passcode_hash) {
    return NextResponse.json({ ok: true });
  }

  if (!verifyPasscode(passcode, board.share_passcode_hash)) {
    return NextResponse.json({ error: "Incorrect passcode." }, { status: 401 });
  }

  const token = signShareToken(slug, board.share_passcode_hash);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(`ag_share_${slug}`, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
  return res;
}
