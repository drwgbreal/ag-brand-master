"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import type { Block, ColumnBlockContent } from "@/types/ag";

interface ColumnBlockProps {
  block: Block;
  readOnly: boolean;
  onUpdateContent: (patch: Partial<ColumnBlockContent>) => void;
}

export default function ColumnBlock({
  block,
  readOnly,
  onUpdateContent,
}: ColumnBlockProps) {
  const c = block.content_json as unknown as ColumnBlockContent;
  const items = c.items || [];
  const [draft, setDraft] = useState("");

  function addItem() {
    const text = draft.trim();
    if (!text) return;
    onUpdateContent({
      items: [...items, { id: crypto.randomUUID(), text }],
    });
    setDraft("");
  }

  return (
    <div className="flex h-full w-full flex-col rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-3 shadow-card">
      <input
        readOnly={readOnly}
        value={c.title || ""}
        onChange={(e) => onUpdateContent({ title: e.target.value })}
        onPointerDown={(e) => !readOnly && e.stopPropagation()}
        placeholder="Column title"
        className="mb-2.5 border-b border-[#E4E4E7] bg-transparent pb-1.5 text-xs font-semibold text-[#18181B] outline-none"
      />

      <div
        onPointerDown={(e) => !readOnly && e.stopPropagation()}
        className="flex-1 space-y-1.5 overflow-y-auto pr-0.5"
      >
        {items.map((item) => (
          <div
            key={item.id}
            className="group flex items-start justify-between gap-2 rounded-md border border-[#E4E4E7] bg-white px-2.5 py-2 text-[11px] text-[#27272A] shadow-sm"
          >
            <span className="flex-1 leading-snug">{item.text}</span>
            {!readOnly && (
              <button
                onClick={() =>
                  onUpdateContent({ items: items.filter((i) => i.id !== item.id) })
                }
                className="opacity-0 text-[#A1A1AA] hover:text-red-500 group-hover:opacity-100"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        ))}
      </div>

      {!readOnly && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="mt-2 flex items-center gap-1"
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addItem()}
            placeholder="Add card..."
            className="flex-1 rounded border border-[#E4E4E7] bg-white px-2 py-1 text-[11px] outline-none focus:border-[#18181B]"
          />
          <button
            onClick={addItem}
            className="rounded bg-[#18181B] p-1 text-white hover:bg-[#27272A]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
