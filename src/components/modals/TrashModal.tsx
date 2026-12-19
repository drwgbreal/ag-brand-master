"use client";

import { RotateCcw, Trash2, X } from "lucide-react";
import type { Block } from "@/types/ag";

interface TrashModalProps {
  open: boolean;
  deletedBlocks: Block[];
  onClose: () => void;
  onRestore: (id: string) => void;
  onPermanentDelete: (id: string) => void;
  onEmptyTrash: () => void;
}

export default function TrashModal({
  open,
  deletedBlocks,
  onClose,
  onRestore,
  onPermanentDelete,
  onEmptyTrash,
}: TrashModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-floating"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-serif text-xl text-[#18181B]">Trash ({deletedBlocks.length})</h2>
          <button onClick={onClose} className="rounded p-1 text-[#71717A] hover:bg-[#F4F4F5]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-72 space-y-2 overflow-y-auto">
          {deletedBlocks.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#A1A1AA]">Trash is empty.</p>
          ) : (
            deletedBlocks.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-xs"
              >
                <span className="truncate font-medium capitalize text-[#27272A]">
                  {b.type.replace("_", " ")}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onRestore(b.id)}
                    className="inline-flex items-center gap-1 rounded border border-[#E4E4E7] bg-white px-2 py-0.5 text-[10px] hover:border-[#18181B]"
                  >
                    <RotateCcw className="h-3 w-3" /> Restore
                  </button>
                  <button
                    onClick={() => onPermanentDelete(b.id)}
                    className="rounded p-1 text-red-500 hover:bg-red-50"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {deletedBlocks.length > 0 && (
          <button
            onClick={onEmptyTrash}
            className="mt-4 w-full rounded-lg border border-red-200 bg-red-50 py-2 text-xs font-medium text-red-700 hover:bg-red-100"
          >
            Empty Trash Permanently
          </button>
        )}
      </div>
    </div>
  );
}
