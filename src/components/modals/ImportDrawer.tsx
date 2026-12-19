"use client";

import { useEffect, useRef, useState } from "react";
import { CloudUpload, ExternalLink, Link2, Loader2, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Attribution } from "@/types/ag";

export type ImportTab = "upload" | "url" | "arena" | "unsplash" | "pinterest";

interface ImportDrawerProps {
  open: boolean;
  initialTab?: ImportTab;
  boardId: string;
  onClose: () => void;
  onInsertImage: (url: string, caption?: string, attribution?: Attribution, assetId?: string) => void;
  onInsertLink: (data: {
    url: string;
    title: string;
    description?: string;
    image?: string;
    favicon?: string;
    siteName?: string;
  }) => void;
  onUploadFile: (file: File) => Promise<{ publicUrl: string; assetId?: string } | null>;
  onNotify: (msg: string, tone?: "info" | "error") => void;
}

interface UrlPreview {
  url: string;
  title: string;
  description?: string;
  image?: string;
  favicon?: string;
  siteName?: string;
}

interface SearchItem {
  id: string;
  title: string;
  description?: string;
  imageUrl?: string | null;
  thumbUrl?: string | null;
  sourceUrl?: string;
  author?: string;
  authorUrl?: string;
  downloadLocation?: string;
}

export default function ImportDrawer({
  open,
  initialTab = "upload",
  boardId,
  onClose,
  onInsertImage,
  onInsertLink,
  onUploadFile,
  onNotify,
}: ImportDrawerProps) {
  const [tab, setTab] = useState<ImportTab>(initialTab);
  const [busy, setBusy] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState("");
  const [preview, setPreview] = useState<UrlPreview | null>(null);
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<SearchItem[]>([]);
  const [configured, setConfigured] = useState<boolean>(true);
  const [pinterestState, setPinterestState] = useState<{
    configured: boolean;
    connected: boolean;
    boards: { id: string; name: string }[];
  }>({ configured: false, connected: false, boards: [] });
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    if (!open || tab !== "pinterest") return;
    fetch("/api/connectors/pinterest/boards")
      .then((r) => r.json())
      .then((data) => {
        setPinterestState({
          configured: Boolean(data.configured),
          connected: Boolean(data.connected),
          boards: data.boards || [],
        });
      })
      .catch(() => {});
  }, [open, tab]);

  if (!open) return null;

  async function handleFileSelect(files: FileList | null) {
    if (!files?.[0]) return;
    setBusy(true);
    try {
      const res = await onUploadFile(files[0]);
      if (res) {
        onInsertImage(res.publicUrl, undefined, undefined, res.assetId);
        onClose();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleFetchUrl() {
    if (!urlInput.trim()) return;
    setBusy(true);
    setPreview(null);
    try {
      const res = await fetch("/api/import/url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || "Could not fetch URL.", "error");
        return;
      }
      setPreview(data);
    } finally {
      setBusy(false);
    }
  }

  async function saveRemoteImage(
    imageUrl: string,
    sourceType: "url" | "arena" | "unsplash" | "pinterest",
    item: { title?: string; sourceUrl?: string; author?: string; authorUrl?: string; downloadLocation?: string },
    id: string
  ) {
    setSavingId(id);
    try {
      const res = await fetch("/api/import/save-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageUrl,
          boardId,
          sourceType,
          sourceUrl: item.sourceUrl,
          attribution: {
            author: item.author,
            authorUrl: item.authorUrl,
            sourceName: sourceType,
            sourceUrl: item.sourceUrl,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || "Failed to save image copy.", "error");
        return;
      }
      if (sourceType === "unsplash" && item.downloadLocation) {
        fetch("/api/connectors/unsplash", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ downloadLocation: item.downloadLocation }),
        }).catch(() => {});
      }
      onInsertImage(
        data.publicUrl,
        item.title,
        {
          author: item.author,
          authorUrl: item.authorUrl,
          sourceName: sourceType,
          sourceUrl: item.sourceUrl,
        },
        data.asset?.id
      );
      onNotify("Saved permanent copy to ag-assets and pinned to board.");
    } finally {
      setSavingId(null);
    }
  }

  async function runSearch(source: "arena" | "unsplash") {
    if (!query.trim()) return;
    setBusy(true);
    setItems([]);
    try {
      const res = await fetch(
        `/api/connectors/${source}?q=${encodeURIComponent(query.trim())}`
      );
      const data = await res.json();
      if (data.configured === false) {
        setConfigured(false);
        return;
      }
      setConfigured(true);
      if (!res.ok) {
        onNotify(data.error || "Search failed.", "error");
        return;
      }
      setItems(data.items || []);
    } finally {
      setBusy(false);
    }
  }

  async function loadPinterestPins(pBoardId: string) {
    setBusy(true);
    try {
      const res = await fetch(
        `/api/connectors/pinterest/pins?boardId=${encodeURIComponent(pBoardId)}`
      );
      const data = await res.json();
      setItems(data.items || []);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-start bg-black/20 backdrop-blur-[1px]" onClick={onClose}>
      <aside
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[400px] flex-col border-r border-[#E4E4E7] bg-white shadow-floating"
      >
        <div className="flex items-center justify-between border-b border-[#E4E4E7] px-5 py-3.5">
          <div>
            <h2 className="font-serif text-xl text-[#18181B]">Import &amp; Inspiration</h2>
            <p className="text-[11px] text-[#71717A]">
              Saved copies persist in Supabase <code className="font-mono">ag-assets</code>.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#18181B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-[#E4E4E7] px-3 py-2 text-[11px] font-medium">
          {(["upload", "url", "arena", "unsplash", "pinterest"] as ImportTab[]).map((t) => (
            <button
              key={t}
              onClick={() => {
                setTab(t);
                setItems([]);
                setConfigured(true);
              }}
              className={cn(
                "rounded-md px-2.5 py-1 capitalize transition",
                tab === t
                  ? "bg-[#18181B] text-white"
                  : "text-[#52525B] hover:bg-[#F4F4F5]"
              )}
            >
              {t === "url" ? "Link" : t === "arena" ? "Are.na" : t}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {tab === "upload" && (
            <div className="space-y-3">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileSelect(e.target.files)}
              />
              <button
                onClick={() => fileRef.current?.click()}
                disabled={busy}
                className="flex h-52 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#D4D4D8] bg-[#FAFAFA] text-[#52525B] transition hover:border-[#18181B]"
              >
                {busy ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                  <CloudUpload className="h-8 w-8 stroke-[1.5] text-[#A1A1AA]" />
                )}
                <span className="text-xs font-medium">
                  {busy ? "Uploading image..." : "Click to upload image (max 15 MB)"}
                </span>
                <span className="text-[10px] text-[#A1A1AA]">
                  JPEG, PNG, WebP, GIF, AVIF, sanitized SVG
                </span>
              </button>
              <p className="text-[11px] text-[#71717A]">
                Tip: You can also drag images directly onto the canvas or press{" "}
                <kbd className="rounded border border-[#E4E4E7] bg-[#F4F4F5] px-1 py-0.5 font-mono text-[10px]">
                  Cmd/Ctrl + V
                </kbd>{" "}
                to paste from your clipboard.
              </p>
            </div>
          )}

          {tab === "url" && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleFetchUrl()}
                  placeholder="https://example.com/campaign"
                  className="flex-1 rounded-lg border border-[#E4E4E7] px-3 py-2 text-xs outline-none focus:border-[#18181B]"
                />
                <button
                  onClick={handleFetchUrl}
                  disabled={busy}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#18181B] px-3 py-2 text-xs font-medium text-white hover:bg-[#27272A]"
                >
                  {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Link2 className="h-3.5 w-3.5" />}
                  Fetch
                </button>
              </div>

              {preview && (
                <div className="overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#FAFAFA]">
                  {preview.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={preview.image}
                      alt={preview.title}
                      className="h-44 w-full object-cover"
                    />
                  )}
                  <div className="space-y-2 p-3">
                    <div className="text-xs font-semibold text-[#18181B]">{preview.title}</div>
                    {preview.description && (
                      <p className="line-clamp-2 text-[11px] text-[#71717A]">
                        {preview.description}
                      </p>
                    )}
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => {
                          onInsertLink(preview);
                          onClose();
                        }}
                        className="flex-1 rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#18181B] hover:bg-[#F4F4F5]"
                      >
                        Pin Link Card
                      </button>
                      {preview.image && (
                        <button
                          onClick={() =>
                            saveRemoteImage(
                              preview.image!,
                              "url",
                              { title: preview.title, sourceUrl: preview.url },
                              "url-preview"
                            )
                          }
                          disabled={savingId === "url-preview"}
                          className="flex-1 rounded-lg bg-[#18181B] px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-[#27272A]"
                        >
                          {savingId === "url-preview" ? "Saving..." : "Save Image Copy"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {(tab === "arena" || tab === "unsplash") && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && runSearch(tab)}
                  placeholder={
                    tab === "arena"
                      ? "Search blocks or paste Are.na channel URL"
                      : "Search editorial photography..."
                  }
                  className="flex-1 rounded-lg border border-[#E4E4E7] px-3 py-2 text-xs outline-none focus:border-[#18181B]"
                />
                <button
                  onClick={() => runSearch(tab)}
                  disabled={busy}
                  className="rounded-lg bg-[#18181B] px-3 py-2 text-white hover:bg-[#27272A]"
                >
                  {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
                </button>
              </div>

              {!configured && tab === "unsplash" && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <strong>Unsplash setup required:</strong> Add{" "}
                  <code className="font-mono">UNSPLASH_ACCESS_KEY</code> to{" "}
                  <code className="font-mono">.env.local</code> to enable photography search.
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="group overflow-hidden rounded-lg border border-[#E4E4E7] bg-[#FAFAFA]"
                  >
                    {item.thumbUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.thumbUrl}
                        alt={item.title}
                        className="h-28 w-full object-cover"
                      />
                    )}
                    <div className="space-y-1.5 p-2">
                      <div className="truncate text-[10px] font-medium text-[#18181B]">
                        {item.title}
                      </div>
                      {item.imageUrl && (
                        <button
                          onClick={() => saveRemoteImage(item.imageUrl!, tab, item, item.id)}
                          disabled={savingId === item.id}
                          className="w-full rounded bg-[#18181B] py-1 text-[10px] font-medium text-white hover:bg-[#27272A] disabled:opacity-60"
                        >
                          {savingId === item.id ? "Saving..." : "Pin to Board"}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "pinterest" && (
            <div className="space-y-3">
              {!pinterestState.configured ? (
                <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 text-xs text-[#52525B]">
                  <p className="font-semibold text-[#18181B]">Setup Required</p>
                  <p className="mt-1 leading-relaxed text-[#71717A]">
                    Add <code className="font-mono">PINTEREST_CLIENT_ID</code> and{" "}
                    <code className="font-mono">PINTEREST_CLIENT_SECRET</code> to{" "}
                    <code className="font-mono">.env.local</code> once your Pinterest Developer
                    app is approved. See <code className="font-mono">.env.example</code> for the
                    callback URI.
                  </p>
                </div>
              ) : !pinterestState.connected ? (
                <a
                  href="/api/connectors/pinterest/auth"
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#18181B] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#27272A]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Connect Pinterest Account
                </a>
              ) : (
                <>
                  <div className="space-y-1.5">
                    {pinterestState.boards.map((pb) => (
                      <button
                        key={pb.id}
                        onClick={() => loadPinterestPins(pb.id)}
                        className="w-full rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-left text-xs font-medium text-[#18181B] hover:border-[#18181B]"
                      >
                        {pb.name}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {items.map((pin) => (
                      <div key={pin.id} className="overflow-hidden rounded-lg border border-[#E4E4E7]">
                        {pin.thumbUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={pin.thumbUrl} alt={pin.title} className="h-24 w-full object-cover" />
                        )}
                        {pin.imageUrl && (
                          <button
                            onClick={() => saveRemoteImage(pin.imageUrl!, "pinterest", pin, pin.id)}
                            disabled={savingId === pin.id}
                            className="w-full bg-[#18181B] py-1 text-[10px] font-medium text-white"
                          >
                            {savingId === pin.id ? "Saving..." : "Import Pin"}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
