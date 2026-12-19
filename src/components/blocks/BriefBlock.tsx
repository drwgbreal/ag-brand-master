"use client";

import { useRef, useState } from "react";
import { CheckCircle2, Circle, Plus } from "lucide-react";
import type { Block, BriefBlockContent } from "@/types/ag";

interface BriefBlockProps {
  block: Block;
  readOnly: boolean;
  onUpdateContent: (patch: Partial<BriefBlockContent>) => void;
  onUploadFile: (file: File) => Promise<{ publicUrl: string } | null>;
}

export default function BriefBlock({
  block,
  readOnly,
  onUpdateContent,
  onUploadFile,
}: BriefBlockProps) {
  const c = block.content_json as unknown as BriefBlockContent;
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function addRefImage(files: FileList | null) {
    if (!files?.[0] || readOnly) return;
    setUploading(true);
    try {
      const res = await onUploadFile(files[0]);
      if (res) {
        onUpdateContent({
          referenceUrls: [...(c.referenceUrls || []), res.publicUrl].slice(0, 4),
        });
      }
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-lg border border-[#E4E4E7] bg-white p-3.5 shadow-card">
      <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-[#F4F4F5] pb-2">
        <div className="flex min-w-0 items-center gap-2">
          {c.badge && (
            <span className="shrink-0 rounded bg-[#18181B] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white">
              {c.badge}
            </span>
          )}
          <input
            readOnly={readOnly}
            value={c.title || ""}
            onChange={(e) => onUpdateContent({ title: e.target.value })}
            onPointerDown={(e) => !readOnly && e.stopPropagation()}
            placeholder="Campaign Brief / Shot Title"
            className="w-full truncate bg-transparent text-xs font-semibold text-[#18181B] outline-none"
          />
        </div>
        <button
          disabled={readOnly}
          onClick={() => onUpdateContent({ approved: !c.approved })}
          onPointerDown={(e) => e.stopPropagation()}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#E4E4E7] px-2 py-0.5 text-[10px] font-medium text-[#52525B] hover:bg-[#F4F4F5]"
        >
          {c.approved ? (
            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
          ) : (
            <Circle className="h-3 w-3 text-[#A1A1AA]" />
          )}
          {c.approved ? "Approved" : "Approve"}
        </button>
      </div>

      <div
        onPointerDown={(e) => !readOnly && e.stopPropagation()}
        className="flex-1 space-y-2 overflow-y-auto pr-0.5 text-[11px]"
      >
        <div>
          <label className="text-[9.5px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
            Objective
          </label>
          <textarea
            readOnly={readOnly}
            rows={2}
            value={c.objective || ""}
            onChange={(e) => onUpdateContent({ objective: e.target.value })}
            placeholder="What should this visual achieve?"
            className="mt-0.5 w-full resize-none rounded border border-[#F4F4F5] bg-[#FAFAFA] px-2 py-1 text-[11px] text-[#18181B] outline-none focus:border-[#D4D4D8]"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[9.5px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
              Audience
            </label>
            <input
              readOnly={readOnly}
              value={c.audience || ""}
              onChange={(e) => onUpdateContent({ audience: e.target.value })}
              placeholder="Target audience"
              className="mt-0.5 w-full rounded border border-[#F4F4F5] bg-[#FAFAFA] px-2 py-1 text-[11px] text-[#18181B] outline-none focus:border-[#D4D4D8]"
            />
          </div>
          <div>
            <label className="text-[9.5px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
              Mood Keywords
            </label>
            <input
              readOnly={readOnly}
              value={c.moodKeywords || ""}
              onChange={(e) => onUpdateContent({ moodKeywords: e.target.value })}
              placeholder="Calm, tactile..."
              className="mt-0.5 w-full rounded border border-[#F4F4F5] bg-[#FAFAFA] px-2 py-1 text-[11px] text-[#18181B] outline-none focus:border-[#D4D4D8]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[9.5px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
              Lighting / Styling
            </label>
            <input
              readOnly={readOnly}
              value={c.lightingStyling || ""}
              onChange={(e) => onUpdateContent({ lightingStyling: e.target.value })}
              placeholder="50mm, soft window..."
              className="mt-0.5 w-full rounded border border-[#F4F4F5] bg-[#FAFAFA] px-2 py-1 text-[11px] text-[#18181B] outline-none focus:border-[#D4D4D8]"
            />
          </div>
          <div>
            <label className="text-[9.5px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
              Location / Talent
            </label>
            <input
              readOnly={readOnly}
              value={c.locationTalent || ""}
              onChange={(e) => onUpdateContent({ locationTalent: e.target.value })}
              placeholder="Studio loft..."
              className="mt-0.5 w-full rounded border border-[#F4F4F5] bg-[#FAFAFA] px-2 py-1 text-[11px] text-[#18181B] outline-none focus:border-[#D4D4D8]"
            />
          </div>
        </div>

        <div>
          <label className="text-[9.5px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
            Reference Thumbnails
          </label>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => addRefImage(e.target.files)}
          />
          <div className="mt-1 flex items-center gap-1.5">
            {(c.referenceUrls || []).map((url, idx) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${url}-${idx}`}
                src={url}
                alt="Ref"
                crossOrigin="anonymous"
                className="h-12 w-12 rounded border border-[#E4E4E7] object-cover"
              />
            ))}
            {!readOnly && (c.referenceUrls || []).length < 4 && (
              <button
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
                className="flex h-12 w-12 items-center justify-center rounded border border-dashed border-[#D4D4D8] bg-[#FAFAFA] text-[#71717A] hover:border-[#18181B]"
                title="Add reference thumbnail"
              >
                <Plus className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
