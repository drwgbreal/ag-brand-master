"use client";

import { useEffect } from "react";
import type { Block, TypographyBlockContent } from "@/types/ag";
import { GOOGLE_FONTS } from "@/lib/templates";

interface TypographyBlockProps {
  block: Block;
  readOnly: boolean;
  onUpdateContent: (patch: Partial<TypographyBlockContent>) => void;
}

export function loadGoogleFont(fontName: string) {
  if (typeof document === "undefined" || !fontName) return;
  const id = `ag-gfont-${fontName.replace(/\s+/g, "-").toLowerCase()}`;
  if (document.getElementById(id)) return;
  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(
    fontName
  ).replace(/%20/g, "+")}:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap`;
  document.head.appendChild(link);
}

export default function TypographyBlock({
  block,
  readOnly,
  onUpdateContent,
}: TypographyBlockProps) {
  const c = block.content_json as unknown as TypographyBlockContent;
  const headingFont = c.headingFont || "Instrument Serif";
  const bodyFont = c.bodyFont || "Inter";
  const tracking = typeof c.tracking === "number" ? c.tracking : -0.02;
  const lineHeight = typeof c.lineHeight === "number" ? c.lineHeight : 1.5;

  useEffect(() => {
    loadGoogleFont(headingFont);
    loadGoogleFont(bodyFont);
  }, [headingFont, bodyFont]);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-lg border border-[#E4E4E7] bg-white p-4 shadow-card">
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#F4F4F5] pb-2">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
          Typography Specimen
        </span>
        {!readOnly && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="flex items-center gap-1.5"
          >
            <select
              value={headingFont}
              onChange={(e) => onUpdateContent({ headingFont: e.target.value })}
              className="rounded border border-[#E4E4E7] bg-[#FAFAFA] px-1.5 py-0.5 text-[10px] text-[#18181B] outline-none"
            >
              {GOOGLE_FONTS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            <span className="text-[10px] text-[#A1A1AA]">/</span>
            <select
              value={bodyFont}
              onChange={(e) => onUpdateContent({ bodyFont: e.target.value })}
              className="rounded border border-[#E4E4E7] bg-[#FAFAFA] px-1.5 py-0.5 text-[10px] text-[#18181B] outline-none"
            >
              {GOOGLE_FONTS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
        <div
          contentEditable={!readOnly}
          suppressContentEditableWarning
          onPointerDown={(e) => !readOnly && e.stopPropagation()}
          onBlur={(e) => onUpdateContent({ sampleHeading: e.currentTarget.textContent || "" })}
          style={{
            fontFamily: `"${headingFont}", Georgia, serif`,
            letterSpacing: `${tracking}em`,
            lineHeight: 1.05,
          }}
          className="text-3xl text-[#18181B] outline-none"
        >
          {c.sampleHeading || "Editorial clarity."}
        </div>

        <div
          contentEditable={!readOnly}
          suppressContentEditableWarning
          onPointerDown={(e) => !readOnly && e.stopPropagation()}
          onBlur={(e) => onUpdateContent({ sampleSubheading: e.currentTarget.textContent || "" })}
          style={{
            fontFamily: `"${headingFont}", Georgia, serif`,
            letterSpacing: `${tracking}em`,
          }}
          className="text-lg text-[#3F3F46] outline-none"
        >
          {c.sampleSubheading || "H1 · Subheading hierarchy"}
        </div>

        <div
          contentEditable={!readOnly}
          suppressContentEditableWarning
          onPointerDown={(e) => !readOnly && e.stopPropagation()}
          onBlur={(e) => onUpdateContent({ sampleBody: e.currentTarget.textContent || "" })}
          style={{
            fontFamily: `"${bodyFont}", Inter, sans-serif`,
            lineHeight,
          }}
          className="text-xs text-[#52525B] outline-none"
        >
          {c.sampleBody ||
            "Paired grotesque body copy sets a calm, readable rhythm for guidelines, narratives, and web chrome."}
        </div>

        <div
          style={{ fontFamily: `"${bodyFont}", Inter, sans-serif` }}
          className="pt-1 text-[10px] uppercase tracking-[0.12em] text-[#A1A1AA]"
        >
          {c.sampleCaption || `CAPTION · ${headingFont} + ${bodyFont}`}
        </div>
      </div>

      {!readOnly && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="mt-3 grid grid-cols-2 gap-3 border-t border-[#F4F4F5] pt-2 text-[10px] text-[#71717A]"
        >
          <label className="flex flex-col gap-1">
            <span>Tracking ({tracking.toFixed(2)}em)</span>
            <input
              type="range"
              min={-0.06}
              max={0.12}
              step={0.01}
              value={tracking}
              onChange={(e) => onUpdateContent({ tracking: Number(e.target.value) })}
              className="accent-[#18181B]"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span>Line height ({lineHeight.toFixed(2)})</span>
            <input
              type="range"
              min={1.1}
              max={2.0}
              step={0.05}
              value={lineHeight}
              onChange={(e) => onUpdateContent({ lineHeight: Number(e.target.value) })}
              className="accent-[#18181B]"
            />
          </label>
        </div>
      )}
    </div>
  );
}
