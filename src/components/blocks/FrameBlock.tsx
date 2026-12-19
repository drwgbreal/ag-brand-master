"use client";

import { Eye, EyeOff, Lock, Presentation, Unlock } from "lucide-react";
import type { Block, FrameBlockContent } from "@/types/ag";
import { cn } from "@/lib/utils";

interface FrameBlockProps {
  block: Block;
  readOnly: boolean;
  onUpdateContent: (patch: Partial<FrameBlockContent>) => void;
  onTogglePublished: () => void;
}

export default function FrameBlock({
  block,
  readOnly,
  onUpdateContent,
  onTogglePublished,
}: FrameBlockProps) {
  const c = block.content_json as unknown as FrameBlockContent;

  return (
    <div
      className={cn(
        "flex h-full w-full flex-col rounded-xl border-2 border-dashed transition",
        block.is_published
          ? "border-[#18181B]/40 bg-white/40"
          : "border-[#D4D4D8] bg-[#FAFAFA]/40"
      )}
    >
      <div className="flex items-center justify-between gap-2 rounded-t-[10px] border-b border-[#E4E4E7]/80 bg-white/90 px-3 py-1.5 backdrop-blur">
        <div className="flex min-w-0 items-center gap-2">
          <Presentation className="h-3.5 w-3.5 shrink-0 text-[#52525B]" />
          <span className="shrink-0 rounded bg-[#F4F4F5] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#52525B]">
            #{c.order ?? 1}
          </span>
          {readOnly ? (
            <span className="truncate text-xs font-medium text-[#18181B]">
              {c.title || "Presentation Frame"}
            </span>
          ) : (
            <input
              value={c.title || ""}
              onChange={(e) => onUpdateContent({ title: e.target.value })}
              onPointerDown={(e) => e.stopPropagation()}
              className="w-48 bg-transparent text-xs font-medium text-[#18181B] outline-none"
              placeholder="Frame title..."
            />
          )}
        </div>

        {!readOnly && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="flex items-center gap-1"
          >
            <button
              onClick={onTogglePublished}
              title={
                block.is_published
                  ? "Published — visible in Frames Only share links"
                  : "Private — hidden from Frames Only share links"
              }
              className={cn(
                "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium transition",
                block.is_published
                  ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  : "bg-[#F4F4F5] text-[#71717A] hover:bg-[#E4E4E7]"
              )}
            >
              {block.is_published ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
              {block.is_published ? "Published" : "Private"}
            </button>
            <button
              onClick={() => onUpdateContent({ locked: !c.locked })}
              className="rounded p-1 text-[#71717A] hover:bg-[#F4F4F5]"
              title={c.locked ? "Unlock frame" : "Lock frame"}
            >
              {c.locked ? <Lock className="h-3 w-3 text-[#18181B]" /> : <Unlock className="h-3 w-3" />}
            </button>
          </div>
        )}
      </div>
      <div className="flex-1" />
    </div>
  );
}
