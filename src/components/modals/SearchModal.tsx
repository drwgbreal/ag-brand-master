"use client";

import { useState } from "react";
import { Search, X } from "lucide-react";
import type { Block } from "@/types/ag";

interface SearchModalProps {
  open: boolean;
  blocks: Block[];
  onClose: () => void;
  onJumpToBlock: (id: string) => void;
}

export default function SearchModal({
  open,
  blocks,
  onClose,
  onJumpToBlock,
}: SearchModalProps) {
  const [query, setQuery] = useState("");
  if (!open) return null;

  const q = query.toLowerCase().trim();
  const matches = blocks.filter((b) => {
    if (b.is_deleted) return false;
    if (!q) return true;
    return (
      b.type.toLowerCase().includes(q) ||
      JSON.stringify(b.content_json).toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/20 pt-24 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-floating"
      >
        <div className="flex items-center gap-2 border-b border-[#F4F4F5] px-4 py-3">
          <Search className="h-4 w-4 text-[#A1A1AA]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes, swatches, briefs, frames..."
            className="flex-1 bg-transparent text-xs outline-none"
          />
          <button onClick={onClose} className="text-[#A1A1AA] hover:text-[#18181B]">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-72 overflow-y-auto p-2">
          {matches.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#A1A1AA]">No matching blocks.</p>
          ) : (
            matches.slice(0, 20).map((b) => {
              const c = b.content_json as Record<string, string | undefined>;
              const label = c.title || c.name || c.text || c.caption || c.placeholderLabel || b.type;
              return (
                <button
                  key={b.id}
                  onClick={() => {
                    onJumpToBlock(b.id);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs hover:bg-[#F4F4F5]"
                >
                  <span className="truncate font-medium text-[#18181B]">
                    {String(label).slice(0, 50)}
                  </span>
                  <span className="ml-2 shrink-0 rounded bg-[#F4F4F5] px-1.5 py-0.5 text-[9px] uppercase text-[#71717A]">
                    {b.type}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
