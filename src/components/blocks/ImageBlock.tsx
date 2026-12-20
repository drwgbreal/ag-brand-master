"use client";

import { useRef, useState } from "react";
import {
  CloudUpload,
  Crop,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  Palette,
  Unlock,
} from "lucide-react";
import type { Block, ImageBlockContent, ImageBlockCrop } from "@/types/ag";
import { extractPaletteFromImageUrl, type ExtractedSwatch } from "@/lib/color-extract";
import ImageCropModal from "@/components/modals/ImageCropModal";
import { cn } from "@/lib/utils";

interface ImageBlockProps {
  block: Block;
  readOnly: boolean;
  onUpdateContent: (patch: Partial<ImageBlockContent>) => void;
  onUploadFile: (file: File) => Promise<{ publicUrl: string; assetId?: string } | null>;
  onSpawnSwatches: (swatches: ExtractedSwatch[]) => void;
  onNotify: (msg: string, tone?: "info" | "error") => void;
}

export default function ImageBlock({
  block,
  readOnly,
  onUpdateContent,
  onUploadFile,
  onSpawnSwatches,
  onNotify,
}: ImageBlockProps) {
  const c = block.content_json as unknown as ImageBlockContent;
  const inputRef = useRef<HTMLInputElement>(null);
  const downPosRef = useRef<{ x: number; y: number } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [cropOpen, setCropOpen] = useState(false);

  async function handleFiles(files: FileList | null) {
    if (!files?.[0] || readOnly) return;
    const file = files[0];
    if (!file.type.startsWith("image/")) {
      onNotify("Please choose an image file (JPEG, PNG, WebP, GIF, SVG, AVIF).", "error");
      return;
    }
    setUploading(true);
    try {
      const uploaded = await onUploadFile(file);
      if (uploaded) {
        onUpdateContent({ url: uploaded.publicUrl, assetId: uploaded.assetId });
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleExtractPalette(e: React.MouseEvent) {
    e.stopPropagation();
    if (!c.url) return;
    setExtracting(true);
    try {
      const swatches = await extractPaletteFromImageUrl(c.url, 5);
      onSpawnSwatches(swatches);
      onNotify(`Extracted ${swatches.length} color swatches onto the board.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Palette extraction failed.", "error");
    } finally {
      setExtracting(false);
    }
  }

  const fit = c.fit || "cover";
  const crop: ImageBlockCrop = c.crop || { x: 50, y: 50, zoom: 1 };

  return (
    <div
      className={cn(
        "group relative flex h-full w-full flex-col overflow-hidden rounded-lg border bg-white shadow-card",
        dragOver ? "border-[#18181B] ring-2 ring-[#18181B]/10" : "border-[#E4E4E7]"
      )}
      onDoubleClick={(e) => {
        if (!readOnly && c.url) {
          e.stopPropagation();
          setCropOpen(true);
        }
      }}
      onDragOver={(e) => {
        if (readOnly) return;
        e.preventDefault();
        e.stopPropagation();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        if (readOnly) return;
        e.preventDefault();
        e.stopPropagation();
        setDragOver(false);
        handleFiles(e.dataTransfer.files);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {c.url ? (
        <>
          <div className="relative flex-1 overflow-hidden bg-[#F4F4F5]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={c.url}
              alt={c.caption || c.placeholderLabel || "Mood board reference"}
              crossOrigin="anonymous"
              draggable={false}
              className={cn(
                "h-full w-full select-none",
                fit === "contain" ? "object-contain" : "object-cover"
              )}
              style={{
                objectPosition: `${crop.x}% ${crop.y}%`,
                transform: crop.zoom > 1 ? `scale(${crop.zoom})` : undefined,
                transformOrigin: `${crop.x}% ${crop.y}%`,
              }}
            />

            {!readOnly && (
              <div className="absolute right-2 top-2 flex items-center gap-1 rounded-md border border-[#E4E4E7] bg-white/95 p-1 opacity-0 shadow-sm backdrop-blur transition group-hover:opacity-100">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setCropOpen(true);
                  }}
                  onPointerDown={(e) => e.stopPropagation()}
                  title="Crop & Reposition (or double-click photo)"
                  className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[10px] font-medium text-[#18181B] hover:bg-[#F4F4F5]"
                >
                  <Crop className="h-3 w-3" />
                  Crop
                </button>
                <button
                  onClick={handleExtractPalette}
                  disabled={extracting}
                  title="Extract Palette from Image"
                  className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[10px] font-medium text-[#18181B] hover:bg-[#F4F4F5]"
                >
                  {extracting ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Palette className="h-3 w-3" />
                  )}
                  Palette
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateContent({ fit: fit === "cover" ? "contain" : "cover" });
                  }}
                  title={fit === "cover" ? "Switch to Contain" : "Switch to Cover"}
                  className="rounded p-1 text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
                >
                  {fit === "cover" ? (
                    <Minimize2 className="h-3 w-3" />
                  ) : (
                    <Maximize2 className="h-3 w-3" />
                  )}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateContent({ lockAspect: !c.lockAspect });
                  }}
                  title={c.lockAspect ? "Unlock Aspect Ratio" : "Lock Aspect Ratio"}
                  className="rounded p-1 text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
                >
                  {c.lockAspect ? (
                    <Lock className="h-3 w-3 text-[#18181B]" />
                  ) : (
                    <Unlock className="h-3 w-3" />
                  )}
                </button>
              </div>
            )}
          </div>

          {(c.caption !== undefined || c.attribution?.author) && (
            <div className="flex items-center justify-between gap-2 border-t border-[#F4F4F5] bg-white px-2.5 py-1.5">
              {readOnly ? (
                <p className="truncate text-[11px] text-[#52525B]">{c.caption}</p>
              ) : (
                <input
                  value={c.caption || ""}
                  onChange={(e) => onUpdateContent({ caption: e.target.value })}
                  onPointerDown={(e) => e.stopPropagation()}
                  placeholder="Add caption..."
                  className="w-full bg-transparent text-[11px] text-[#52525B] outline-none placeholder:text-[#A1A1AA]"
                />
              )}
              {c.attribution?.author && (
                <a
                  href={c.attribution.authorUrl || c.attribution.sourceUrl || "#"}
                  target="_blank"
                  rel="noreferrer"
                  onPointerDown={(e) => e.stopPropagation()}
                  className="shrink-0 text-[10px] text-[#A1A1AA] hover:text-[#18181B] hover:underline"
                >
                  {c.attribution.author}
                </a>
              )}
            </div>
          )}
        </>
      ) : (
        <button
          type="button"
          disabled={readOnly || uploading}
          onPointerDown={(e) => {
            downPosRef.current = { x: e.clientX, y: e.clientY };
          }}
          onClick={(e) => {
            if (downPosRef.current) {
              const dist = Math.hypot(
                e.clientX - downPosRef.current.x,
                e.clientY - downPosRef.current.y
              );
              downPosRef.current = null;
              if (dist > 6) return;
            }
            inputRef.current?.click();
          }}
          className="flex h-full w-full cursor-grab flex-col items-center justify-center gap-2 bg-[#FAFAFA] px-4 text-center text-[#71717A] transition hover:bg-[#F4F4F5] active:cursor-grabbing"
        >
          {uploading ? (
            <Loader2 className="h-6 w-6 animate-spin text-[#52525B]" />
          ) : (
            <CloudUpload className="h-7 w-7 stroke-[1.5] text-[#A1A1AA]" />
          )}
          <span className="text-[11px] font-medium text-[#71717A]">
            {uploading ? "Uploading to ag-assets..." : c.placeholderLabel || "Drop or click to upload"}
          </span>
        </button>
      )}

      {c.url && (
        <ImageCropModal
          open={cropOpen}
          imageUrl={c.url}
          initialCrop={c.crop}
          initialFit={fit}
          aspectRatio={block.width / Math.max(1, block.height)}
          onClose={() => setCropOpen(false)}
          onApply={(nextCrop, nextFit) =>
            onUpdateContent({ crop: nextCrop, fit: nextFit })
          }
        />
      )}
    </div>
  );
}
