"use client";

import { useState } from "react";
import { Lock, Loader2, Play } from "lucide-react";
import type { Block, FrameBlockContent } from "@/types/ag";
import BlockRenderer from "@/components/blocks/BlockRenderer";
import PresentMode from "@/components/modals/PresentMode";
import ThemeToggle from "@/components/ui/ThemeToggle";

export function PasscodeGate({ slug, title }: { slug: string; title: string }) {
  const [passcode, setPasscode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/share/${slug}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Incorrect passcode.");
        return;
      }
      window.location.reload();
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="ag-dot-grid flex min-h-screen items-center justify-center px-4" style={{ backgroundSize: "24px 24px" }}>
      <div className="w-full max-w-sm rounded-2xl border border-[#E4E4E7] bg-white p-8 text-center shadow-floating">
        <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#F4F4F5] text-[#18181B]">
          <Lock className="h-5 w-5" />
        </div>
        <h1 className="font-serif text-2xl text-[#18181B]">{title}</h1>
        <p className="mt-1 text-xs text-[#71717A]">Enter the passcode to view this shared board.</p>
        <form onSubmit={submit} className="mt-5 space-y-3">
          <input
            type="password"
            required
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Passcode"
            className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-center text-sm outline-none focus:border-[#18181B]"
          />
          {error && <p className="text-xs text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#18181B] py-2 text-xs font-medium text-white hover:bg-[#27272A]"
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Unlock Board
          </button>
        </form>
      </div>
    </main>
  );
}

interface SharedBoardViewProps {
  boardTitle: string;
  shareMode: "full" | "frames_only";
  blocks: Block[];
}

export default function SharedBoardView({
  boardTitle,
  shareMode,
  blocks,
}: SharedBoardViewProps) {
  const [presentOpen, setPresentOpen] = useState(false);

  const visibleBlocks = blocks.filter(
    (b) => !b.is_deleted && !b.is_unsorted && b.type !== "frame"
  );
  const frames = blocks
    .filter((b) => b.type === "frame" && !b.is_deleted)
    .sort(
      (a, b) =>
        ((a.content_json as unknown as FrameBlockContent).order ?? 1) -
        ((b.content_json as unknown as FrameBlockContent).order ?? 1)
    );

  return (
    <div className="min-h-screen bg-[#F4F4F5]">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#E4E4E7] bg-white/90 px-5 backdrop-blur">
        <div className="flex items-center gap-3">
          <span className="font-serif text-xl text-[#18181B]">AG!</span>
          <span className="h-4 w-px bg-[#E4E4E7]" />
          <h1 className="truncate font-serif text-xl text-[#18181B]">{boardTitle}</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden rounded-full bg-[#F4F4F5] px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-[#71717A] sm:inline">
            {shareMode === "frames_only" ? "Published Frames" : "Shared Board"}
          </span>
          <ThemeToggle />
          <button
            onClick={() => setPresentOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#18181B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#27272A]"
          >
            <Play className="h-3 w-3 fill-current" /> Present
          </button>
        </div>
      </header>

      {/* Mobile-friendly scrollable editorial grid / deck */}
      <main className="mx-auto max-w-6xl space-y-8 p-5 md:p-8">
        {shareMode === "frames_only" && frames.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D4D4D8] bg-white p-12 text-center text-sm text-[#71717A]">
            No published presentation frames are available on this link yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleBlocks.map((block) => (
              <div
                key={block.id}
                className="min-h-[180px] overflow-hidden rounded-xl"
              >
                <BlockRenderer
                  block={block}
                  allSwatches={[]}
                  readOnly={true}
                  onUpdateContent={() => {}}
                  onTogglePublished={() => {}}
                  onUploadFile={async () => null}
                  onSpawnSwatches={() => {}}
                  onOpenSubboard={() => {}}
                  onNotify={() => {}}
                />
              </div>
            ))}
          </div>
        )}
      </main>

      <PresentMode
        open={presentOpen}
        boardTitle={boardTitle}
        blocks={blocks}
        onClose={() => setPresentOpen(false)}
      />
    </div>
  );
}
