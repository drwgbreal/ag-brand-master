"use client";

import { Download, FileText } from "lucide-react";
import type { Block, FileBlockContent } from "@/types/ag";
import { formatBytes } from "@/lib/utils";

interface FileBlockProps {
  block: Block;
}

export default function FileBlock({ block }: FileBlockProps) {
  const c = block.content_json as unknown as FileBlockContent;

  return (
    <a
      href={c.url || "#"}
      target="_blank"
      rel="noreferrer"
      onPointerDown={(e) => e.stopPropagation()}
      className="flex h-full w-full items-center gap-3 rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-3 shadow-card transition hover:border-[#18181B]"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F4F4F5] text-[#52525B]">
        <FileText className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-medium text-[#18181B]">
          {c.filename || "Attachment"}
        </div>
        <div className="text-[10px] text-[#A1A1AA]">{formatBytes(c.sizeBytes || 0)}</div>
      </div>
      <Download className="h-4 w-4 shrink-0 text-[#71717A]" />
    </a>
  );
}
