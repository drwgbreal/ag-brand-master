"use client";

import { FolderOpen } from "lucide-react";
import type { Block, SubboardBlockContent } from "@/types/ag";

interface SubboardBlockProps {
  block: Block;
  onOpenSubboard: (childBoardId: string | undefined, blockId: string, title: string) => void;
}

export default function SubboardBlock({ block, onOpenSubboard }: SubboardBlockProps) {
  const c = block.content_json as unknown as SubboardBlockContent;
  const count = c.cardCount ?? 0;

  return (
    <div
      onDoubleClick={(e) => {
        e.stopPropagation();
        onOpenSubboard(c.childBoardId, block.id, c.title || "Sub-board");
      }}
      title="Double-click to open sub-board"
      className="flex h-full w-full cursor-pointer items-center gap-3 rounded-lg border border-[#E4E4E7] bg-white px-4 py-3 shadow-card transition hover:border-[#18181B] hover:shadow-card-hover"
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#E4E4E7] bg-[#F4F4F5] text-[#52525B]">
        <FolderOpen className="h-5 w-5 stroke-[1.6]" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-[#18181B]">
          {c.title || "Sub-board"}
        </div>
        <div className="text-[11px] text-[#71717A]">
          {count} {count === 1 ? "card" : "cards"}
        </div>
      </div>
    </div>
  );
}
