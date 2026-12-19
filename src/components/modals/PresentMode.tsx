"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { Block, FrameBlockContent } from "@/types/ag";
import BlockRenderer from "@/components/blocks/BlockRenderer";

interface PresentModeProps {
  open: boolean;
  boardTitle: string;
  blocks: Block[];
  onClose: () => void;
}

export default function PresentMode({
  open,
  boardTitle,
  blocks,
  onClose,
}: PresentModeProps) {
  const frames = blocks
    .filter((b) => b.type === "frame" && !b.is_deleted)
    .sort((a, b) => {
      const ao = (a.content_json as unknown as FrameBlockContent).order ?? 1;
      const bo = (b.content_json as unknown as FrameBlockContent).order ?? 1;
      return ao - bo;
    });

  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    setIndex(0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setIndex((i) => Math.min(Math.max(0, frames.length - 1), i + 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, frames.length, onClose]);

  if (!open) return null;

  const currentFrame = frames[index];
  const slideBlocks = currentFrame
    ? blocks.filter(
        (b) =>
          !b.is_deleted &&
          !b.is_unsorted &&
          b.id !== currentFrame.id &&
          b.x + b.width / 2 >= currentFrame.x &&
          b.x + b.width / 2 <= currentFrame.x + currentFrame.width &&
          b.y + b.height / 2 >= currentFrame.y &&
          b.y + b.height / 2 <= currentFrame.y + currentFrame.height
      )
    : blocks.filter((b) => !b.is_deleted && !b.is_unsorted && b.type !== "frame");

  const viewW = currentFrame?.width || 1160;
  const viewH = currentFrame?.height || 720;
  const originX = currentFrame?.x || 20;
  const originY = currentFrame?.y || 20;

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-[#F4F4F5]">
      <div className="flex h-12 items-center justify-between border-b border-[#E4E4E7] bg-white px-6">
        <div className="flex items-center gap-3">
          <span className="font-serif text-lg text-[#18181B]">AG!</span>
          <span className="h-3.5 w-px bg-[#E4E4E7]" />
          <span className="font-serif text-lg text-[#52525B]">
            {currentFrame
              ? (currentFrame.content_json as unknown as FrameBlockContent).title ||
                `Slide ${index + 1}`
              : boardTitle}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {frames.length > 0 && (
            <span className="font-mono text-xs text-[#71717A]">
              {index + 1} / {frames.length}
            </span>
          )}
          <button
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E7] px-2.5 py-1 text-xs font-medium text-[#18181B] hover:bg-[#F4F4F5]"
          >
            <X className="h-3.5 w-3.5" /> Exit
          </button>
        </div>
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden p-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentFrame?.id || "all"}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            style={{ width: viewW, height: viewH }}
            className="relative max-h-full max-w-full overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-floating"
          >
            {slideBlocks.map((b) => (
              <div
                key={b.id}
                style={{
                  position: "absolute",
                  left: b.x - originX,
                  top: b.y - originY,
                  width: b.width,
                  height: b.height,
                  zIndex: b.z_index,
                }}
              >
                <BlockRenderer
                  block={b}
                  allSwatches={[]}
                  readOnly={true}
                  onUpdateContent={() => {}}
                  onTogglePublished={() => {}}
                  onUploadFile={async () => null}
                  onSpawnSwatches={() => {}}
                  onOpenSubboard={() => {}}
                  onNotify={() => {}}
                />
              </div>
            ))}
          </motion.div>
        </AnimatePresence>

        {frames.length > 1 && (
          <>
            <button
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              disabled={index === 0}
              className="absolute left-5 rounded-full border border-[#E4E4E7] bg-white p-2.5 shadow-card transition hover:border-[#18181B] disabled:opacity-30"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              onClick={() => setIndex((i) => Math.min(frames.length - 1, i + 1))}
              disabled={index >= frames.length - 1}
              className="absolute right-5 rounded-full border border-[#E4E4E7] bg-white p-2.5 shadow-card transition hover:border-[#18181B] disabled:opacity-30"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
