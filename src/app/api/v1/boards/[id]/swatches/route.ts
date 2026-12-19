import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authenticateApiRequest } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { hexToCmyk, hexToHsl, hexToRgb, isValidHex, normalizeHex } from "@/lib/color-utils";

const swatchSchema = z.object({
  name: z.string().min(1).max(60),
  hex: z.string().refine(isValidHex, "Invalid HEX color"),
  notes: z.string().max(200).optional(),
  x: z.number().optional(),
  y: z.number().optional(),
});

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const userId = await authenticateApiRequest(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = createAdminClient();
  const { data: board } = await admin
    .from("boards")
    .select("created_by")
    .eq("id", id)
    .maybeSingle();
  if (!board || board.created_by !== userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data } = await admin
    .from("blocks")
    .select("id, content_json")
    .eq("board_id", id)
    .eq("type", "swatch")
    .eq("is_deleted", false);

  const swatches = (data ?? []).map((row) => {
    const c = row.content_json as { name?: string; hex?: string; notes?: string };
    const hex = normalizeHex(c.hex || "#CCCED2");
    return {
      id: row.id,
      name: c.name || "Untitled",
      hex,
      rgb: hexToRgb(hex),
      hsl: hexToHsl(hex),
      cmyk: hexToCmyk(hex),
      notes: c.notes || "",
    };
  });

  return NextResponse.json({ swatches });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const userId = await authenticateApiRequest(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const parsed = swatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid swatch payload." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: board } = await admin
    .from("boards")
    .select("created_by")
    .eq("id", id)
    .maybeSingle();
  if (!board || board.created_by !== userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const hex = normalizeHex(parsed.data.hex);
  const { data: block, error } = await admin
    .from("blocks")
    .insert({
      board_id: id,
      type: "swatch",
      x: parsed.data.x ?? 910,
      y: parsed.data.y ?? 100,
      width: 195,
      height: 205,
      z_index: 5,
      content_json: {
        name: parsed.data.name,
        hex,
        notes: parsed.data.notes || "",
      },
      created_by: userId,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ block }, { status: 201 });
}
