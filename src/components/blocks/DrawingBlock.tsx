"use client";

import type { Block, DrawingBlockContent } from "@/types/ag";

interface DrawingBlockProps {
  block: Block;
}

export default function DrawingBlock({ block }: DrawingBlockProps) {
  const c = block.content_json as unknown as DrawingBlockContent;

  return (
    <div className="pointer-events-none flex h-full w-full items-center justify-center">
      <svg
        viewBox={c.viewBox || "0 0 200 100"}
        className="h-full w-full overflow-visible"
        fill="none"
      >
        <path
          d={c.pathData || ""}
          stroke={c.stroke || "#18181B"}
          strokeWidth={c.strokeWidth || 2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
