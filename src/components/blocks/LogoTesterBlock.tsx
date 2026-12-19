"use client";

import { useRef, useState } from "react";
import { CloudUpload, Loader2 } from "lucide-react";
import type { Block, LogoTesterBlockContent } from "@/types/ag";
import { cn } from "@/lib/utils";

interface LogoTesterBlockProps {
  block: Block;
  allSwatches: { id: string; name: string; hex: string }[];
  readOnly: boolean;
  onUpdateContent: (patch: Partial<LogoTesterBlockContent>) => void;
  onUploadFile: (file: File) => Promise<{ publicUrl: string } | null>;
}

export default function LogoTesterBlock({
  block,
  allSwatches,
  readOnly,
  onUpdateContent,
  onUploadFile,
}: LogoTesterBlockProps) {
  const c = block.content_json as unknown as LogoTesterBlockContent;
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const bg = c.background || "light";
  const isCustomHex = bg.startsWith("#");

  async function handleFile(files: FileList | null) {
    if (!files?.[0] || readOnly) return;
    setUploading(true);
    try {
      const res = await onUploadFile(files[0]);
      if (res) onUpdateContent({ logoUrl: res.publicUrl });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-lg border border-[#E4E4E7] bg-white shadow-card">
      <div className="flex items-center justify-between gap-2 border-b border-[#F4F4F5] px-3 py-2">
        <span className="truncate text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
          {c.label || "Logo & Contrast Tester"}
        </span>

        {!readOnly && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="flex items-center gap-1"
          >
            {(["light", "dark", "checkerboard"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => onUpdateContent({ background: mode })}
                title={`${mode} background`}
                className={cn(
                  "h-4 w-4 rounded border transition",
                  mode === "light" && "bg-white",
                  mode === "dark" && "bg-[#18181B]",
                  mode === "checkerboard" && "ag-checkerboard",
                  bg === mode ? "border-[#18181B] ring-1 ring-[#18181B]" : "border-[#D4D4D8]"
                )}
              />
            ))}
            {allSwatches.slice(0, 4).map((s) => (
              <button
                key={s.id}
                onClick={() => onUpdateContent({ background: s.hex })}
                title={s.name}
                className={cn(
                  "h-4 w-4 rounded border transition",
                  bg === s.hex ? "border-[#18181B] ring-1 ring-[#18181B]" : "border-[#D4D4D8]"
                )}
                style={{ backgroundColor: s.hex }}
              />
            ))}
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/svg+xml,image/webp"
        className="hidden"
        onChange={(e) => handleFile(e.target.files)}
      />

      <div
        onClick={() => !readOnly && !c.logoUrl && inputRef.current?.click()}
        className={cn(
          "ag-preserve-color relative flex flex-1 items-center justify-center p-6 transition",
          !isCustomHex && bg === "light" && "bg-white text-[#18181B]",
          !isCustomHex && bg === "dark" && "bg-[#18181B] text-white",
          !isCustomHex && bg === "checkerboard" && "ag-checkerboard text-[#18181B]",
          !c.logoUrl && !readOnly && "cursor-pointer"
        )}
        style={isCustomHex ? { backgroundColor: bg } : undefined}
      >
        {c.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={c.logoUrl}
            alt={c.label || "Brand logo"}
            crossOrigin="anonymous"
            draggable={false}
            className="max-h-full max-w-full object-contain"
          />
        ) : (
          <div className="flex flex-col items-center gap-1.5 text-center opacity-70">
            {uploading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <CloudUpload className="h-6 w-6 stroke-[1.5]" />
            )}
            <span className="text-[11px]">Upload PNG or SVG logo</span>
          </div>
        )}

        {c.logoUrl && !readOnly && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              inputRef.current?.click();
            }}
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute bottom-2 right-2 rounded border border-[#E4E4E7] bg-white/90 px-2 py-0.5 text-[10px] font-medium text-[#18181B] shadow-sm hover:bg-white"
          >
            Replace
          </button>
        )}
      </div>
    </div>
  );
}
