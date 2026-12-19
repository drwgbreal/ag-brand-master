"use client";

import { ExternalLink, Link2 } from "lucide-react";
import type { Block, LinkBlockContent } from "@/types/ag";

interface LinkBlockProps {
  block: Block;
}

export default function LinkBlock({ block }: LinkBlockProps) {
  const c = block.content_json as unknown as LinkBlockContent;

  return (
    <a
      href={c.url || "#"}
      target="_blank"
      rel="noreferrer"
      onPointerDown={(e) => e.stopPropagation()}
      className="flex h-full w-full flex-col overflow-hidden rounded-lg border border-[#E4E4E7] bg-white shadow-card transition hover:border-[#18181B]"
    >
      {c.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={c.image}
          alt={c.title || "Link preview"}
          crossOrigin="anonymous"
          className="h-28 w-full object-cover"
        />
      ) : (
        <div className="flex h-20 items-center justify-center bg-[#F4F4F5] text-[#A1A1AA]">
          <Link2 className="h-5 w-5" />
        </div>
      )}
      <div className="flex flex-1 flex-col justify-between p-3">
        <div>
          <div className="line-clamp-2 text-xs font-semibold text-[#18181B]">
            {c.title || c.url}
          </div>
          {c.description && (
            <p className="mt-1 line-clamp-2 text-[10.5px] text-[#71717A]">
              {c.description}
            </p>
          )}
        </div>
        <div className="mt-2 flex items-center justify-between text-[10px] text-[#A1A1AA]">
          <span className="truncate">{c.siteName || c.url}</span>
          <ExternalLink className="h-3 w-3 shrink-0" />
        </div>
      </div>
    </a>
  );
}
