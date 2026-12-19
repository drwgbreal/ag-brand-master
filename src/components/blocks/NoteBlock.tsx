"use client";

import type { Block, NoteBlockContent } from "@/types/ag";
import { AlignCenter, AlignLeft, AlignRight, Bold, GripHorizontal, Italic } from "lucide-react";
import { cn } from "@/lib/utils";

interface NoteBlockProps {
  block: Block;
  readOnly: boolean;
  headingFont?: string;
  bodyFont?: string;
  onUpdateContent: (patch: Partial<NoteBlockContent>) => void;
}

export default function NoteBlock({
  block,
  readOnly,
  headingFont,
  bodyFont,
  onUpdateContent,
}: NoteBlockProps) {
  const c = block.content_json as unknown as NoteBlockContent;
  const preset = c.preset || "body";
  const align = c.align || "left";

  const fontFamily =
    preset === "display"
      ? headingFont
        ? `"${headingFont}", Georgia, serif`
        : "var(--font-serif), Georgia, serif"
      : bodyFont
        ? `"${bodyFont}", Inter, sans-serif`
        : "var(--font-sans), Inter, sans-serif";

  return (
    <div className="group flex h-full w-full flex-col rounded-lg border border-[#E4E4E7] bg-white px-4 pb-4 pt-2 shadow-card">
      {!readOnly && (
        <div
          className="mb-1.5 flex items-center justify-between gap-1 border-b border-[#F4F4F5] pb-1.5 opacity-60 transition group-hover:opacity-100"
        >
          <div className="flex cursor-grab items-center gap-1 active:cursor-grabbing">
            <GripHorizontal className="h-3.5 w-3.5 text-[#A1A1AA]" />
            <select
              value={preset}
              onPointerDown={(e) => e.stopPropagation()}
              onChange={(e) =>
                onUpdateContent({ preset: e.target.value as NoteBlockContent["preset"] })
              }
              className="rounded bg-[#F4F4F5] px-1.5 py-0.5 text-[10px] font-medium text-[#52525B] outline-none"
            >
              <option value="display">Display Heading</option>
              <option value="subheading">Subheading</option>
              <option value="body">Body Copy</option>
            </select>
          </div>

          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="flex items-center gap-0.5"
          >
            <button
              onClick={() => onUpdateContent({ bold: !c.bold })}
              className={cn(
                "rounded p-1 text-[#71717A] hover:bg-[#F4F4F5]",
                c.bold && "bg-[#F4F4F5] text-[#18181B]"
              )}
            >
              <Bold className="h-3 w-3" />
            </button>
            <button
              onClick={() => onUpdateContent({ italic: !c.italic })}
              className={cn(
                "rounded p-1 text-[#71717A] hover:bg-[#F4F4F5]",
                c.italic && "bg-[#F4F4F5] text-[#18181B]"
              )}
            >
              <Italic className="h-3 w-3" />
            </button>
            <button
              onClick={() => onUpdateContent({ align: "left" })}
              className={cn("rounded p-1 text-[#71717A] hover:bg-[#F4F4F5]", align === "left" && "text-[#18181B]")}
            >
              <AlignLeft className="h-3 w-3" />
            </button>
            <button
              onClick={() => onUpdateContent({ align: "center" })}
              className={cn("rounded p-1 text-[#71717A] hover:bg-[#F4F4F5]", align === "center" && "text-[#18181B]")}
            >
              <AlignCenter className="h-3 w-3" />
            </button>
            <button
              onClick={() => onUpdateContent({ align: "right" })}
              className={cn("rounded p-1 text-[#71717A] hover:bg-[#F4F4F5]", align === "right" && "text-[#18181B]")}
            >
              <AlignRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}

      {readOnly ? (
        <div
          style={{ fontFamily, textAlign: align }}
          className={cn(
            "flex-1 whitespace-pre-wrap text-[#18181B]",
            preset === "display" && "text-2xl leading-tight tracking-tight",
            preset === "subheading" && "text-sm font-medium leading-snug text-[#27272A]",
            preset === "body" && "text-xs leading-relaxed text-[#52525B]",
            c.bold && "font-bold",
            c.italic && "italic"
          )}
        >
          {c.text || ""}
        </div>
      ) : (
        <textarea
          value={c.text || ""}
          onChange={(e) => onUpdateContent({ text: e.target.value })}
          onPointerDown={(e) => e.stopPropagation()}
          placeholder={c.placeholder || "Start typing..."}
          style={{ fontFamily, textAlign: align }}
          className={cn(
            "h-full w-full flex-1 resize-none bg-transparent text-[#18181B] outline-none placeholder:text-[#A1A1AA]",
            preset === "display" && "text-2xl leading-tight tracking-tight",
            preset === "subheading" && "text-sm font-medium leading-snug text-[#27272A]",
            preset === "body" && "text-xs leading-relaxed text-[#52525B]",
            c.bold && "font-bold",
            c.italic && "italic"
          )}
        />
      )}
    </div>
  );
}
