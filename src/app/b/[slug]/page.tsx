import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyShareToken } from "@/lib/crypto";
import SharedBoardView, { PasscodeGate } from "@/components/share/SharedBoardView";
import type { Block } from "@/types/ag";

export default async function SharedBoardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const admin = createAdminClient();

  const { data: board } = await admin
    .from("boards")
    .select(
      "id, title, slug, is_public, share_mode, share_permission, share_passcode_hash, share_expires_at"
    )
    .eq("slug", slug)
    .maybeSingle();

  if (!board || !board.is_public) {
    notFound();
  }

  if (board.share_expires_at && new Date(board.share_expires_at).getTime() < Date.now()) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F4F4F5] p-6 text-center">
        <div className="max-w-sm rounded-2xl border border-[#E4E4E7] bg-white p-8 shadow-card">
          <div className="mb-2 font-serif text-3xl text-[#18181B]">AG!</div>
          <h1 className="text-sm font-semibold text-[#18181B]">This share link has expired.</h1>
          <p className="mt-1 text-xs text-[#71717A]">
            Ask the board owner to generate a new expiration date.
          </p>
        </div>
      </main>
    );
  }

  if (board.share_passcode_hash) {
    const cookieStore = await cookies();
    const token = cookieStore.get(`ag_share_${slug}`)?.value;
    if (!token || !verifyShareToken(token, slug, board.share_passcode_hash)) {
      return <PasscodeGate slug={slug} title={board.title} />;
    }
  }

  const { data: allBlocks } = await admin
    .from("blocks")
    .select("*")
    .eq("board_id", board.id)
    .eq("is_deleted", false)
    .eq("is_unsorted", false)
    .order("z_index", { ascending: true });

  let filteredBlocks = (allBlocks as Block[]) ?? [];

  // Enforce Selective Visibility server-side for Frames Only mode
  if (board.share_mode === "frames_only") {
    const publishedFrames = filteredBlocks.filter(
      (b) => b.type === "frame" && b.is_published
    );
    filteredBlocks = filteredBlocks.filter((b) => {
      if (b.type === "frame") return b.is_published;
      if (b.is_published) return true;
      const cx = b.x + b.width / 2;
      const cy = b.y + b.height / 2;
      return publishedFrames.some(
        (f) => cx >= f.x && cx <= f.x + f.width && cy >= f.y && cy <= f.y + f.height
      );
    });
  }

  return (
    <SharedBoardView
      boardTitle={board.title}
      shareMode={board.share_mode as "full" | "frames_only"}
      blocks={filteredBlocks}
    />
  );
}
