"use client";

import { useEffect, useState } from "react";
import {
  Download,
  FileText,
  FolderOpen,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { AssetRecord } from "@/types/ag";
import { cn, formatBytes, timeAgo } from "@/lib/utils";

interface AssetLibraryModalProps {
  open: boolean;
  boardId?: string;
  onClose: () => void;
  onInsertAsset?: (asset: AssetRecord) => void;
  onNotify?: (msg: string, tone?: "info" | "error") => void;
}

export default function AssetLibraryModal({
  open,
  boardId,
  onClose,
  onInsertAsset,
  onNotify,
}: AssetLibraryModalProps) {
  const [scope, setScope] = useState<"board" | "all">(boardId ? "board" : "all");
  const [assets, setAssets] = useState<AssetRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setError(null);
    const url =
      scope === "board" && boardId
        ? `/api/assets?boardId=${encodeURIComponent(boardId)}`
        : "/api/assets";

    fetch(url)
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        if (data.error) {
          setError(data.error);
          setAssets([]);
        } else {
          setAssets(data.assets || []);
        }
      })
      .catch(() => {
        if (active) setError("Could not load uploaded files.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, scope, boardId]);

  if (!open) return null;

  async function handleDelete(asset: AssetRecord) {
    if (
      !confirm(
        "Permanently delete this uploaded file from Supabase Storage? Any board card using it will lose this image."
      )
    ) {
      return;
    }
    setDeletingId(asset.id);
    try {
      const res = await fetch(`/api/assets?id=${encodeURIComponent(asset.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify?.(data.error || "Could not delete file.", "error");
        setError(data.error || "Could not delete file.");
        return;
      }
      setAssets((prev) => prev.filter((a) => a.id !== asset.id));
      onNotify?.("Deleted file from ag-assets storage.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-floating"
      >
        <div className="flex items-center justify-between border-b border-[#E4E4E7] px-6 py-4">
          <div>
            <h2 className="font-serif text-2xl text-[#18181B]">Uploaded Files</h2>
            <p className="text-xs text-[#71717A]">
              View, reuse, download, or permanently delete files stored in{" "}
              <code className="font-mono">ag-assets</code>.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {boardId && (
              <div className="flex rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-0.5 text-[11px]">
                <button
                  onClick={() => setScope("board")}
                  className={cn(
                    "rounded-md px-2.5 py-1 font-medium transition",
                    scope === "board"
                      ? "bg-[#18181B] text-white"
                      : "text-[#52525B] hover:text-[#18181B]"
                  )}
                >
                  This board
                </button>
                <button
                  onClick={() => setScope("all")}
                  className={cn(
                    "rounded-md px-2.5 py-1 font-medium transition",
                    scope === "all"
                      ? "bg-[#18181B] text-white"
                      : "text-[#52525B] hover:text-[#18181B]"
                  )}
                >
                  All files
                </button>
              </div>
            )}
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#18181B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex h-48 items-center justify-center text-xs text-[#71717A]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading files...
            </div>
          ) : assets.length === 0 ? (
            <div className="flex h-52 flex-col items-center justify-center rounded-xl border border-dashed border-[#D4D4D8] bg-[#FAFAFA] text-center">
              <FolderOpen className="mb-2 h-7 w-7 stroke-[1.5] text-[#A1A1AA]" />
              <p className="text-xs font-medium text-[#18181B]">No uploaded files yet</p>
              <p className="mt-1 text-[11px] text-[#71717A]">
                Images pasted, uploaded, or imported from links will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {assets.map((asset) => {
                const isImage = asset.mime_type.startsWith("image/");
                const filename =
                  asset.storage_path.split("/").pop()?.replace(/^\d+-/, "") ||
                  "file";

                return (
                  <div
                    key={asset.id}
                    className="group flex flex-col overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#FAFAFA]"
                  >
                    <div className="relative flex h-28 items-center justify-center overflow-hidden bg-[#F4F4F5]">
                      {isImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={asset.public_url}
                          alt={filename}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <FileText className="h-8 w-8 text-[#71717A]" />
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between gap-2 p-2.5">
                      <div>
                        <p
                          className="truncate text-[11px] font-medium text-[#18181B]"
                          title={filename}
                        >
                          {filename}
                        </p>
                        <p className="text-[10px] text-[#71717A]">
                          {formatBytes(asset.size_bytes)} · {timeAgo(asset.created_at)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        {onInsertAsset && (
                          <button
                            onClick={() => {
                              onInsertAsset(asset);
                              onClose();
                            }}
                            title="Add to board"
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-md bg-[#18181B] px-2 py-1 text-[10px] font-medium text-white hover:bg-[#27272A]"
                          >
                            <Plus className="h-3 w-3" /> Add
                          </button>
                        )}
                        <a
                          href={asset.public_url}
                          target="_blank"
                          rel="noreferrer"
                          title="Open / Download"
                          className="rounded-md border border-[#E4E4E7] bg-white p-1 text-[#52525B] hover:border-[#18181B] hover:text-[#18181B]"
                        >
                          <Download className="h-3 w-3" />
                        </a>
                        <button
                          onClick={() => handleDelete(asset)}
                          disabled={deletingId === asset.id}
                          title="Delete permanently"
                          className="rounded-md border border-[#E4E4E7] bg-white p-1 text-red-500 hover:bg-red-50 disabled:opacity-50"
                        >
                          {deletingId === asset.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Trash2 className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
