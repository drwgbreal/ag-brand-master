"use client";

import { MessageSquare } from "lucide-react";
import type { Block, CommentBlockContent } from "@/types/ag";

interface CommentBlockProps {
  block: Block;
  readOnly: boolean;
  onUpdateContent: (patch: Partial<CommentBlockContent>) => void;
}

export default function CommentBlock({
  block,
  readOnly,
  onUpdateContent,
}: CommentBlockProps) {
  const c = block.content_json as unknown as CommentBlockContent;

  return (
    <div className="flex h-full w-full flex-col rounded-xl border border-amber-200 bg-amber-50/90 p-3 shadow-card">
      <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold text-amber-800">
        <MessageSquare className="h-3 w-3" />
        <span>{c.authorName || "Comment"}</span>
      </div>
      <textarea
        readOnly={readOnly}
        value={c.text || ""}
        onChange={(e) => onUpdateContent({ text: e.target.value })}
        onPointerDown={(e) => !readOnly && e.stopPropagation()}
        placeholder="Leave feedback or note..."
        className="flex-1 resize-none bg-transparent text-[11px] leading-relaxed text-amber-950 outline-none placeholder:text-amber-700/60"
      />
    </div>
  );
}
