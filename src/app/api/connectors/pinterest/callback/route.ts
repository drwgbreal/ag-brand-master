import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { encryptJson } from "@/lib/crypto";

export async function GET(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  if (!user) {
    return NextResponse.redirect(`${appUrl}/login`);
  }

  const params = new URL(req.url).searchParams;
  const code = params.get("code");
  const state = params.get("state");
  const cookieState = req.cookies.get("ag_pinterest_state")?.value;

  if (!code || !state || !cookieState || state !== cookieState) {
    return NextResponse.redirect(`${appUrl}/?pinterest=error`);
  }

  const clientId = process.env.PINTEREST_CLIENT_ID;
  const clientSecret = process.env.PINTEREST_CLIENT_SECRET;
  const redirectUri =
    process.env.PINTEREST_REDIRECT_URI || `${appUrl}/api/connectors/pinterest/callback`;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${appUrl}/?pinterest=unconfigured`);
  }

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const tokenRes = await fetch("https://api.pinterest.com/v5/oauth/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
    }),
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(`${appUrl}/?pinterest=token_failed`);
  }

  const tokenData = await tokenRes.json();
  const expiresAt = tokenData.expires_in
    ? new Date(Date.now() + tokenData.expires_in * 1000).toISOString()
    : null;

  await supabase.from("integrations").upsert(
    {
      user_id: user.id,
      provider: "pinterest",
      encrypted_tokens_json: encryptJson(tokenData),
      expires_at: expiresAt,
    },
    { onConflict: "user_id,provider" }
  );

  const response = NextResponse.redirect(`${appUrl}/?pinterest=connected`);
  response.cookies.delete("ag_pinterest_state");
  return response;
}
