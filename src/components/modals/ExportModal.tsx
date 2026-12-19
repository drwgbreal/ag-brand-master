"use client";

import { useState } from "react";
import { Code2, FileImage, FileText, Loader2, X } from "lucide-react";
import type { Block } from "@/types/ag";
import { generateCssTokens, generateJsonTokens } from "@/lib/export-tokens";
import { slugify } from "@/lib/slug";

interface ExportModalProps {
  open: boolean;
  boardTitle: string;
  blocks: Block[];
  canvasExportRef: React.RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onNotify: (msg: string, tone?: "info" | "error") => void;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ExportModal({
  open,
  boardTitle,
  blocks,
  canvasExportRef,
  onClose,
  onNotify,
}: ExportModalProps) {
  const [busy, setBusy] = useState<string | null>(null);

  if (!open) return null;
  const baseName = slugify(boardTitle);

  async function exportPng() {
    if (!canvasExportRef.current) return;
    setBusy("png");
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(canvasExportRef.current, {
        backgroundColor: "#F4F4F5",
        width: 1280,
        height: 820,
        cacheBust: true,
        pixelRatio: 2,
      });
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      downloadBlob(blob, `${baseName}.png`);
      onNotify("Exported PNG image.");
    } catch (err) {
      onNotify(
        err instanceof Error
          ? err.message
          : "PNG export failed. Ensure images have CORS headers enabled.",
        "error"
      );
    } finally {
      setBusy(null);
    }
  }

  async function exportPdf() {
    if (!canvasExportRef.current) return;
    setBusy("pdf");
    try {
      const { toPng } = await import("html-to-image");
      const { jsPDF } = await import("jspdf");
      const dataUrl = await toPng(canvasExportRef.current, {
        backgroundColor: "#F4F4F5",
        width: 1280,
        height: 820,
        cacheBust: true,
        pixelRatio: 1.5,
      });
      const pdf = new jsPDF({ orientation: "landscape", unit: "px", format: [1280, 820] });
      pdf.addImage(dataUrl, "PNG", 0, 0, 1280, 820);
      pdf.save(`${baseName}-deck.pdf`);
      onNotify("Exported PDF deck.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "PDF export failed.", "error");
    } finally {
      setBusy(null);
    }
  }

  function exportCss() {
    const css = generateCssTokens(boardTitle, blocks);
    downloadBlob(new Blob([css], { type: "text/css" }), `${baseName}-tokens.css`);
    onNotify("Downloaded CSS design tokens.");
  }

  function exportJson() {
    const json = generateJsonTokens(boardTitle, blocks);
    downloadBlob(new Blob([json], { type: "application/json" }), `${baseName}-tokens.json`);
    onNotify("Downloaded JSON design tokens.");
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[#E4E4E7] bg-white p-6 shadow-floating"
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl text-[#18181B]">Export Deliverables</h2>
            <p className="text-xs text-[#71717A]">
              CORS-safe assets from <code className="font-mono">ag-assets</code>.
            </p>
          </div>
          <button onClick={onClose} className="rounded p-1 text-[#71717A] hover:bg-[#F4F4F5]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          <button
            onClick={exportPng}
            disabled={busy !== null}
            className="flex w-full items-center gap-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3.5 text-left transition hover:border-[#18181B]"
          >
            {busy === "png" ? (
              <Loader2 className="h-5 w-5 animate-spin text-[#18181B]" />
            ) : (
              <FileImage className="h-5 w-5 text-[#52525B]" />
            )}
            <div>
              <div className="text-xs font-semibold text-[#18181B]">Export PNG Snapshot</div>
              <div className="text-[11px] text-[#71717A]">High-resolution 2× board image.</div>
            </div>
          </button>

          <button
            onClick={exportPdf}
            disabled={busy !== null}
            className="flex w-full items-center gap-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3.5 text-left transition hover:border-[#18181B]"
          >
            {busy === "pdf" ? (
              <Loader2 className="h-5 w-5 animate-spin text-[#18181B]" />
            ) : (
              <FileText className="h-5 w-5 text-[#52525B]" />
            )}
            <div>
              <div className="text-xs font-semibold text-[#18181B]">Export PDF Deck</div>
              <div className="text-[11px] text-[#71717A]">Client-ready landscape PDF sheet.</div>
            </div>
          </button>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              onClick={exportCss}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E4E4E7] bg-white py-2.5 text-xs font-medium text-[#18181B] hover:border-[#18181B]"
            >
              <Code2 className="h-3.5 w-3.5" /> CSS Variables
            </button>
            <button
              onClick={exportJson}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E4E4E7] bg-white py-2.5 text-xs font-medium text-[#18181B] hover:border-[#18181B]"
            >
              <Code2 className="h-3.5 w-3.5" /> JSON Tokens
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
