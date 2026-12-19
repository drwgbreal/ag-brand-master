"use client";

import { useState } from "react";
import { ArrowDownLeft, Inbox, Trash2, X } from "lucide-react";
import type { Block, ImageBlockContent, NoteBlockContent, SwatchBlockContent } from "@/types/ag";

interface UnsortedTrayProps {
  items: Block[];
  readOnly: boolean;
  onPlaceOnCanvas: (blockId: string) => void;
  onDelete: (blockId: string) => void;
}

export default function UnsortedTray({
  items,
  readOnly,
  onPlaceOnCanvas,
  onDelete,
}: UnsortedTrayProps) {
  const [open, setOpen] = useState(false);

  if (readOnly) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="fixed right-4 top-[66px] z-30 inline-flex items-center gap-2 rounded-full border border-[#E4E4E7] bg-white px-3.5 py-1.5 text-xs font-medium text-[#18181B] shadow-card transition hover:border-[#18181B]"
      >
        <Inbox className="h-3.5 w-3.5 text-[#71717A]" />
        <span>{items.length} Unsorted</span>
      </button>

      {open && (
        <aside className="fixed bottom-4 right-4 top-[106px] z-30 flex w-[280px] flex-col rounded-2xl border border-[#E4E4E7] bg-white shadow-floating">
          <div className="flex items-center justify-between border-b border-[#F4F4F5] px-4 py-3">
            <div>
              <h3 className="text-xs font-semibold text-[#18181B]">Unsorted Tray</h3>
              <p className="text-[10px] text-[#71717A]">
                Staging dock for pasted &amp; imported items.
              </p>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="rounded p-1 text-[#71717A] hover:bg-[#F4F4F5]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
            {items.length === 0 ? (
              <div className="flex h-40 flex-col items-center justify-center text-center text-xs text-[#A1A1AA]">
                <Inbox className="mb-2 h-6 w-6 stroke-[1.5]" />
                No unsorted notes or media.
              </div>
            ) : (
              items.map((block) => {
                const img = block.content_json as unknown as ImageBlockContent;
                const note = block.content_json as unknown as NoteBlockContent;
                const swatch = block.content_json as unknown as SwatchBlockContent;

                return (
                  <div
                    key={block.id}
                    className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-2.5"
                  >
                    {block.type === "image" && img.url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={img.url}
                        alt=""
                        className="mb-2 h-24 w-full rounded-lg object-cover"
                      />
                    ) : block.type === "swatch" ? (
                      <div
                        className="mb-2 h-10 w-full rounded-lg border border-[#E4E4E7]"
                        style={{ backgroundColor: swatch.hex || "#CCCED2" }}
                      />
                    ) : (
                      <p className="mb-2 line-clamp-2 text-[11px] text-[#52525B]">
                        {note.text || `${block.type} item`}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-medium uppercase text-[#A1A1AA]">
                        {block.type}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => onPlaceOnCanvas(block.id)}
                          className="inline-flex items-center gap-1 rounded bg-[#18181B] px-2 py-0.5 text-[10px] font-medium text-white hover:bg-[#27272A]"
                        >
                          <ArrowDownLeft className="h-3 w-3" /> Place
                        </button>
                        <button
                          onClick={() => onDelete(block.id)}
                          className="rounded p-1 text-[#A1A1AA] hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      )}
    </>
  );
}
