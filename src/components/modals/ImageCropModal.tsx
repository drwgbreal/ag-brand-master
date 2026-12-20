"use client";

import { useEffect, useRef, useState } from "react";
import { Crop, RotateCcw, X, ZoomIn } from "lucide-react";
import type { ImageBlockCrop } from "@/types/ag";
import { cn } from "@/lib/utils";

interface ImageCropModalProps {
  open: boolean;
  imageUrl: string;
  initialCrop?: ImageBlockCrop;
  initialFit?: "cover" | "contain";
  aspectRatio?: number;
  onClose: () => void;
  onApply: (crop: ImageBlockCrop, fit: "cover" | "contain") => void;
}

const DEFAULT_CROP: ImageBlockCrop = { x: 50, y: 50, zoom: 1 };

export default function ImageCropModal({
  open,
  imageUrl,
  initialCrop,
  initialFit = "cover",
  aspectRatio = 4 / 3,
  onClose,
  onApply,
}: ImageCropModalProps) {
  const [crop, setCrop] = useState<ImageBlockCrop>(initialCrop || DEFAULT_CROP);
  const [fit, setFit] = useState<"cover" | "contain">(initialFit);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setCrop(initialCrop || DEFAULT_CROP);
    setFit(initialFit);
  }, [open, initialCrop, initialFit]);

  if (!open) return null;

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.preventDefault();
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: crop.x,
      origY: crop.y,
    };
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current || !frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    const dxPct = ((e.clientX - dragRef.current.startX) / Math.max(1, rect.width)) * 100;
    const dyPct = ((e.clientY - dragRef.current.startY) / Math.max(1, rect.height)) * 100;
    // Moving mouse right shifts focal point left so image follows the cursor naturally
    const x = Math.max(0, Math.min(100, dragRef.current.origX - dxPct));
    const y = Math.max(0, Math.min(100, dragRef.current.origY - dyPct));
    setCrop((prev) => ({
      ...prev,
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
    }));
  }

  function onPointerUp() {
    dragRef.current = null;
  }

  const clampedAspect = Math.max(0.55, Math.min(2.2, aspectRatio || 1));

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-floating"
      >
        <div className="flex items-center justify-between border-b border-[#E4E4E7] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Crop className="h-4 w-4 text-[#52525B]" />
            <div>
              <h2 className="font-serif text-xl leading-none text-[#18181B]">
                Crop &amp; Reposition
              </h2>
              <p className="mt-0.5 text-[11px] text-[#71717A]">
                Drag the photo to reframe it inside this frame, or zoom in.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#18181B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Interactive Crop Stage */}
        <div className="flex min-h-[340px] items-center justify-center bg-[#F4F4F5] p-6">
          <div
            ref={frameRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            style={{
              aspectRatio: String(clampedAspect),
              maxHeight: 380,
              width: clampedAspect >= 1 ? "100%" : "auto",
              height: clampedAspect < 1 ? 360 : "auto",
            }}
            className="relative cursor-grab overflow-hidden rounded-lg border-2 border-[#18181B] bg-[#18181B]/10 shadow-floating active:cursor-grabbing select-none"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt="Crop preview"
              draggable={false}
              className={cn(
                "h-full w-full pointer-events-none select-none",
                fit === "contain" ? "object-contain" : "object-cover"
              )}
              style={{
                objectPosition: `${crop.x}% ${crop.y}%`,
                transform: `scale(${crop.zoom})`,
                transformOrigin: `${crop.x}% ${crop.y}%`,
              }}
            />
            {/* Rule-of-thirds overlay */}
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-35">
              {Array.from({ length: 9 }).map((_, i) => (
                <div key={i} className="border border-white/70" />
              ))}
            </div>
          </div>
        </div>

        {/* Controls Footer */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E4E4E7] bg-white px-5 py-3.5">
          <div className="flex flex-1 items-center gap-4">
            <label className="flex min-w-[180px] flex-1 items-center gap-2 text-xs text-[#52525B]">
              <ZoomIn className="h-3.5 w-3.5 shrink-0" />
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={crop.zoom}
                onChange={(e) =>
                  setCrop((prev) => ({ ...prev, zoom: Number(e.target.value) }))
                }
                className="w-full accent-[#18181B]"
              />
              <span className="w-9 text-right font-mono text-[11px]">
                {crop.zoom.toFixed(1)}×
              </span>
            </label>

            <div className="flex rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-0.5 text-[11px]">
              <button
                onClick={() => setFit("cover")}
                className={cn(
                  "rounded-md px-2 py-1 font-medium transition",
                  fit === "cover"
                    ? "bg-[#18181B] text-white"
                    : "text-[#52525B] hover:text-[#18181B]"
                )}
              >
                Fill
              </button>
              <button
                onClick={() => setFit("contain")}
                className={cn(
                  "rounded-md px-2 py-1 font-medium transition",
                  fit === "contain"
                    ? "bg-[#18181B] text-white"
                    : "text-[#52525B] hover:text-[#18181B]"
                )}
              >
                Fit
              </button>
            </div>

            <button
              onClick={() => {
                setCrop(DEFAULT_CROP);
                setFit("cover");
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E7] px-2.5 py-1.5 text-[11px] font-medium text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="rounded-lg border border-[#E4E4E7] px-3 py-1.5 text-xs font-medium text-[#52525B] hover:bg-[#F4F4F5]"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                onApply(crop, fit);
                onClose();
              }}
              className="rounded-lg bg-[#18181B] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#27272A]"
            >
              Apply Crop
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
