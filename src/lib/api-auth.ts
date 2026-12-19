import { NextRequest } from "next/server";
import { createAdminClient } from "./supabase/admin";
import { hashApiToken } from "./crypto";

/**
 * Validates `Authorization: Bearer ag_...` tokens for MCP-ready headless endpoints.
 */
export async function authenticateApiRequest(req: NextRequest): Promise<string | null> {
  const header = req.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return null;
  const rawToken = header.slice(7).trim();
  if (!rawToken.startsWith("ag_")) return null;

  const tokenHash = hashApiToken(rawToken);
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("api_tokens")
    .select("id, user_id")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (error || !data) return null;

  await admin
    .from("api_tokens")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", data.id);

  return data.user_id as string;
}
