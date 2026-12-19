"use client";

import { useState } from "react";
import { CheckSquare, Plus, Square, X } from "lucide-react";
import type { Block, TodoBlockContent } from "@/types/ag";
import { cn } from "@/lib/utils";

interface TodoBlockProps {
  block: Block;
  readOnly: boolean;
  onUpdateContent: (patch: Partial<TodoBlockContent>) => void;
}

export default function TodoBlock({ block, readOnly, onUpdateContent }: TodoBlockProps) {
  const c = block.content_json as unknown as TodoBlockContent;
  const items = c.items || [];
  const [draft, setDraft] = useState("");

  function addItem() {
    const text = draft.trim();
    if (!text) return;
    onUpdateContent({
      items: [...items, { id: crypto.randomUUID(), text, done: false }],
    });
    setDraft("");
  }

  return (
    <div className="flex h-full w-full flex-col rounded-lg border border-[#E4E4E7] bg-white p-3.5 shadow-card">
      <input
        readOnly={readOnly}
        value={c.title || ""}
        onChange={(e) => onUpdateContent({ title: e.target.value })}
        onPointerDown={(e) => !readOnly && e.stopPropagation()}
        placeholder="To-do list"
        className="mb-2 border-b border-[#F4F4F5] bg-transparent pb-1.5 text-xs font-semibold text-[#18181B] outline-none"
      />

      <div
        onPointerDown={(e) => !readOnly && e.stopPropagation()}
        className="flex-1 space-y-1.5 overflow-y-auto"
      >
        {items.map((item) => (
          <div key={item.id} className="group flex items-start gap-2 text-[11px]">
            <button
              disabled={readOnly}
              onClick={() =>
                onUpdateContent({
                  items: items.map((i) =>
                    i.id === item.id ? { ...i, done: !i.done } : i
                  ),
                })
              }
              className="mt-0.5 text-[#52525B]"
            >
              {item.done ? (
                <CheckSquare className="h-3.5 w-3.5 text-[#18181B]" />
              ) : (
                <Square className="h-3.5 w-3.5 text-[#A1A1AA]" />
              )}
            </button>
            <span
              className={cn(
                "flex-1 leading-snug text-[#27272A]",
                item.done && "text-[#A1A1AA] line-through"
              )}
            >
              {item.text}
            </span>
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
          className="mt-2 flex items-center gap-1 border-t border-[#F4F4F5] pt-2"
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addItem()}
            placeholder="Add task..."
            className="flex-1 bg-transparent text-[11px] outline-none placeholder:text-[#A1A1AA]"
          />
          <button
            onClick={addItem}
            className="rounded p-0.5 text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
