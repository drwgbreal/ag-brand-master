"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Pipette, X } from "lucide-react";
import type { Block, SwatchBlockContent } from "@/types/ag";
import {
  approximateColorName,
  getContrastRatio,
  getWcagRating,
  hexToCmyk,
  hexToHsl,
  hexToRgb,
  hslToHex,
  isValidHex,
  normalizeHex,
} from "@/lib/color-utils";
import { cn } from "@/lib/utils";

interface SwatchBlockProps {
  block: Block;
  allSwatches: { id: string; name: string; hex: string }[];
  readOnly: boolean;
  onUpdateContent: (patch: Partial<SwatchBlockContent>) => void;
}

declare global {
  interface Window {
    EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
  }
}

export default function SwatchBlock({
  block,
  allSwatches,
  readOnly,
  onUpdateContent,
}: SwatchBlockProps) {
  const c = block.content_json as unknown as SwatchBlockContent;
  const hex = normalizeHex(c.hex || "#CCCED2");
  const rgb = hexToRgb(hex);
  const hsl = hexToHsl(hex);
  const cmyk = hexToCmyk(hex);

  const [open, setOpen] = useState(false);
  const [hexDraft, setHexDraft] = useState(hex);
  const [copied, setCopied] = useState<string | null>(null);
  const [compareHex, setCompareHex] = useState(c.compareHex || "#FFFFFF");
  const wheelRef = useRef<HTMLCanvasElement>(null);
  const chipDownRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setHexDraft(hex);
  }, [hex]);

  useEffect(() => {
    if (!open || !wheelRef.current) return;
    const canvas = wheelRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const size = canvas.width;
    const radius = size / 2;

    ctx.clearRect(0, 0, size, size);
    for (let angle = 0; angle < 360; angle += 1) {
      const start = ((angle - 1) * Math.PI) / 180;
      const end = ((angle + 1) * Math.PI) / 180;
      const grad = ctx.createRadialGradient(radius, radius, 0, radius, radius, radius);
      grad.addColorStop(0, `hsl(${angle}, 0%, ${hsl.l}%)`);
      grad.addColorStop(1, `hsl(${angle}, 100%, ${hsl.l}%)`);
      ctx.beginPath();
      ctx.moveTo(radius, radius);
      ctx.arc(radius, radius, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    }
  }, [open, hsl.l]);

  function handleWheelPointer(e: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = wheelRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const dx = e.clientX - rect.left - cx;
    const dy = e.clientY - rect.top - cy;
    const dist = Math.min(cx, Math.sqrt(dx * dx + dy * dy));
    let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (angle < 0) angle += 360;
    const sat = Math.round((dist / cx) * 100);
    const nextHex = hslToHex({ h: Math.round(angle), s: sat, l: hsl.l });
    onUpdateContent({ hex: nextHex, name: approximateColorName(nextHex) });
  }

  async function handleEyeDropper() {
    if (!window.EyeDropper) return;
    try {
      const res = await new window.EyeDropper().open();
      const nextHex = normalizeHex(res.sRGBHex);
      onUpdateContent({ hex: nextHex, name: approximateColorName(nextHex) });
    } catch {
      // User cancelled eyedropper
    }
  }

  function copyValue(label: string, val: string) {
    navigator.clipboard.writeText(val).catch(() => {});
    setCopied(label);
    setTimeout(() => setCopied(null), 1200);
  }

  const contrastRatio = getContrastRatio(hex, compareHex);
  const wcag = getWcagRating(contrastRatio);

  return (
    <div className="relative flex h-full w-full flex-col rounded-lg border border-[#E4E4E7] bg-white shadow-card">
      {/* Pantone-style Color Chip Top */}
      <button
        type="button"
        onPointerDown={(e) => {
          chipDownRef.current = { x: e.clientX, y: e.clientY };
        }}
        onClick={(e) => {
          if (readOnly) return;
          e.stopPropagation();
          if (chipDownRef.current) {
            const dist = Math.hypot(
              e.clientX - chipDownRef.current.x,
              e.clientY - chipDownRef.current.y
            );
            chipDownRef.current = null;
            if (dist > 6) return;
          }
          setOpen((v) => !v);
        }}
        className="min-h-[96px] flex-1 cursor-grab rounded-t-lg transition hover:brightness-[0.98] active:cursor-grabbing"
        style={{ backgroundColor: hex }}
        title={readOnly ? hex : "Drag to move · Click to edit color & contrast"}
      />

      {/* Metadata Footer */}
      <div className="flex flex-col gap-0.5 rounded-b-lg bg-white px-3 py-2.5">
        <div className="flex items-center justify-between gap-1">
          {readOnly ? (
            <span className="truncate text-xs font-semibold text-[#18181B]">
              {c.name || "Grey"}
            </span>
          ) : (
            <input
              value={c.name || ""}
              onChange={(e) => onUpdateContent({ name: e.target.value })}
              onPointerDown={(e) => e.stopPropagation()}
              placeholder="Color name"
              className="w-full truncate bg-transparent text-xs font-semibold text-[#18181B] outline-none"
            />
          )}
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => copyValue("HEX", hex)}
            className="shrink-0 rounded p-0.5 text-[#A1A1AA] hover:bg-[#F4F4F5] hover:text-[#18181B]"
            title="Copy HEX"
          >
            {copied === "HEX" ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
          </button>
        </div>

        <div className="flex items-center justify-between font-mono text-[10px] text-[#52525B]">
          <span>{hex}</span>
          <span className="text-[#A1A1AA]">
            {rgb.r},{rgb.g},{rgb.b}
          </span>
        </div>
        <div className="flex items-center justify-between font-mono text-[9.5px] text-[#A1A1AA]">
          <span>
            HSL {hsl.h}° {hsl.s}% {hsl.l}%
          </span>
          <span>
            C{cmyk.c} M{cmyk.m} Y{cmyk.y} K{cmyk.k}
          </span>
        </div>
      </div>

      {/* Interactive Color Wheel & WCAG Contrast Popover */}
      {open && !readOnly && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="absolute left-full top-0 z-50 ml-3 w-[256px] rounded-xl border border-[#E4E4E7] bg-white p-3.5 shadow-floating"
        >
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#18181B]">Color &amp; Contrast</span>
            <button
              onClick={() => setOpen(false)}
              className="rounded p-0.5 text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#18181B]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-col items-center gap-2.5">
            <canvas
              ref={wheelRef}
              width={148}
              height={148}
              onClick={handleWheelPointer}
              className="cursor-crosshair rounded-full border border-[#E4E4E7]"
            />

            <div className="w-full space-y-1">
              <div className="flex justify-between text-[10px] text-[#71717A]">
                <span>Lightness</span>
                <span>{hsl.l}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={95}
                value={hsl.l}
                onChange={(e) => {
                  const nextHex = hslToHex({ h: hsl.h, s: hsl.s, l: Number(e.target.value) });
                  onUpdateContent({ hex: nextHex });
                }}
                className="w-full accent-[#18181B]"
              />
            </div>

            <div className="flex w-full items-center gap-1.5">
              <input
                value={hexDraft}
                onChange={(e) => {
                  setHexDraft(e.target.value);
                  if (isValidHex(e.target.value)) {
                    onUpdateContent({ hex: normalizeHex(e.target.value) });
                  }
                }}
                className="flex-1 rounded-md border border-[#E4E4E7] px-2 py-1 font-mono text-xs text-[#18181B] outline-none focus:border-[#18181B]"
              />
              {typeof window !== "undefined" && window.EyeDropper && (
                <button
                  onClick={handleEyeDropper}
                  title="Eyedropper"
                  className="rounded-md border border-[#E4E4E7] p-1.5 text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
                >
                  <Pipette className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex w-full gap-1 font-mono text-[10px]">
              <button
                onClick={() => copyValue("RGB", `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`)}
                className="flex-1 rounded border border-[#E4E4E7] py-1 text-[#52525B] hover:bg-[#F4F4F5]"
              >
                {copied === "RGB" ? "Copied!" : "RGB"}
              </button>
              <button
                onClick={() => copyValue("HSL", `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`)}
                className="flex-1 rounded border border-[#E4E4E7] py-1 text-[#52525B] hover:bg-[#F4F4F5]"
              >
                {copied === "HSL" ? "Copied!" : "HSL"}
              </button>
              <button
                onClick={() =>
                  copyValue("CMYK", `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`)
                }
                className="flex-1 rounded border border-[#E4E4E7] py-1 text-[#52525B] hover:bg-[#F4F4F5]"
              >
                {copied === "CMYK" ? "Copied!" : "CMYK"}
              </button>
            </div>

            {/* WCAG Contrast Checker */}
            <div className="w-full rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-2">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[10px] font-medium text-[#52525B]">WCAG Contrast</span>
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 text-[9px] font-semibold",
                    wcag === "AAA" && "bg-emerald-100 text-emerald-800",
                    wcag === "AA" && "bg-emerald-50 text-emerald-700",
                    wcag === "AA Large" && "bg-amber-100 text-amber-800",
                    wcag === "Fail" && "bg-red-100 text-red-700"
                  )}
                >
                  {contrastRatio}:1 · {wcag}
                </span>
              </div>
              <div className="flex flex-wrap gap-1">
                <button
                  onClick={() => {
                    setCompareHex("#FFFFFF");
                    onUpdateContent({ compareHex: "#FFFFFF" });
                  }}
                  className={cn(
                    "rounded border px-1.5 py-0.5 text-[9px]",
                    compareHex === "#FFFFFF" ? "border-[#18181B] bg-white font-semibold" : "border-[#E4E4E7] bg-white"
                  )}
                >
                  White
                </button>
                <button
                  onClick={() => {
                    setCompareHex("#000000");
                    onUpdateContent({ compareHex: "#000000" });
                  }}
                  className={cn(
                    "rounded border px-1.5 py-0.5 text-[9px] text-white",
                    compareHex === "#000000" ? "border-[#18181B] bg-[#18181B] font-semibold" : "border-[#E4E4E7] bg-[#18181B]"
                  )}
                >
                  Black
                </button>
                {allSwatches
                  .filter((s) => s.id !== block.id)
                  .slice(0, 6)
                  .map((s) => (
                    <button
                      key={s.id}
                      onClick={() => {
                        setCompareHex(s.hex);
                        onUpdateContent({ compareHex: s.hex });
                      }}
                      title={`Compare against ${s.name} (${s.hex})`}
                      className={cn(
                        "h-4 w-4 rounded border",
                        compareHex === s.hex ? "border-[#18181B] ring-1 ring-[#18181B]" : "border-[#D4D4D8]"
                      )}
                      style={{ backgroundColor: s.hex }}
                    />
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
