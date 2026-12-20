"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type {
  Attribution,
  Block,
  BlockConnection,
  BlockType,
  Board,
  BoardMember,
  BoardSettings,
  BreadcrumbItem,
  CollaboratorPresence,
} from "@/types/ag";
import type { ExtractedSwatch } from "@/lib/color-extract";
import { createClient } from "@/lib/supabase/client";
import LeftToolRail, { type CanvasToolMode } from "./LeftToolRail";
import TopHeaderBar from "./TopHeaderBar";
import UnsortedTray from "./UnsortedTray";
import SpatialCanvas from "./SpatialCanvas";
import ImportDrawer, { type ImportTab } from "@/components/modals/ImportDrawer";
import AssetLibraryModal from "@/components/modals/AssetLibraryModal";
import ShareModal from "@/components/modals/ShareModal";
import PresentMode from "@/components/modals/PresentMode";
import ExportModal from "@/components/modals/ExportModal";
import TrashModal from "@/components/modals/TrashModal";
import SearchModal from "@/components/modals/SearchModal";
import SettingsModal from "@/components/modals/SettingsModal";

interface BoardWorkspaceProps {
  initialBoard: Board;
  initialBlocks: Block[];
  initialConnections: BlockConnection[];
  initialMembers: BoardMember[];
  breadcrumbs: BreadcrumbItem[];
  currentUser: { id: string; email: string; name: string };
  readOnly?: boolean;
}

const DEFAULT_SETTINGS: BoardSettings = {
  dotGrid: true,
  snapToGrid: false,
  lockLayout: false,
  hidePrivateFrames: false,
};

const CURSOR_COLORS = ["#18181B", "#C06C4A", "#0F766E", "#1D4ED8", "#7C2D12", "#581C87"];

const DEFAULT_SIZES: Record<BlockType, { w: number; h: number }> = {
  image: { w: 260, h: 240 },
  swatch: { w: 195, h: 205 },
  note: { w: 250, h: 140 },
  typography: { w: 420, h: 330 },
  logo_tester: { w: 340, h: 230 },
  brief: { w: 340, h: 330 },
  subboard: { w: 240, h: 92 },
  frame: { w: 720, h: 460 },
  column: { w: 260, h: 300 },
  todo: { w: 260, h: 220 },
  table: { w: 420, h: 220 },
  link: { w: 260, h: 230 },
  comment: { w: 220, h: 130 },
  file: { w: 250, h: 80 },
  drawing: { w: 200, h: 120 },
};

function defaultContentForType(type: BlockType): Record<string, unknown> {
  switch (type) {
    case "image":
      return { placeholderLabel: "Drop or click to upload", fit: "cover" };
    case "swatch":
      return { name: "Grey", hex: "#CCCED2" };
    case "note":
      return { preset: "body", text: "", placeholder: "Start typing..." };
    case "typography":
      return {
        headingFont: "Instrument Serif",
        bodyFont: "Inter",
        sampleHeading: "Editorial clarity.",
        sampleSubheading: "Subheading hierarchy",
        sampleBody: "Use clean grotesque sans body copy paired with an expressive serif title.",
        tracking: -0.02,
        lineHeight: 1.5,
      };
    case "logo_tester":
      return { label: "Logo Lockup", background: "light" };
    case "brief":
      return {
        title: "Campaign Shot",
        badge: "Brief",
        objective: "",
        audience: "",
        moodKeywords: "",
        lightingStyling: "",
        locationTalent: "",
        approved: false,
        referenceUrls: [],
      };
    case "subboard":
      return { title: "New sub-board", cardCount: 0 };
    case "frame":
      return { title: "Presentation Slide", order: 1 };
    case "column":
      return { title: "New column", items: [] };
    case "todo":
      return { title: "To-do", items: [{ id: crypto.randomUUID(), text: "", done: false }] };
    case "table":
      return {
        title: "Comparison Table",
        headers: ["Item", "Direction", "Notes"],
        rows: [["", "", ""]],
      };
    case "comment":
      return { text: "", authorName: "Director" };
    default:
      return {};
  }
}

export default function BoardWorkspace({
  initialBoard,
  initialBlocks,
  initialConnections,
  initialMembers,
  breadcrumbs,
  currentUser,
  readOnly = false,
}: BoardWorkspaceProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const canvasExportRef = useRef<HTMLDivElement | null>(null);
  const fileUploadRef = useRef<HTMLInputElement>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const contentTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const lastCursorSentRef = useRef(0);

  const [board, setBoard] = useState<Board>({
    ...initialBoard,
    settings_json: { ...DEFAULT_SETTINGS, ...(initialBoard.settings_json || {}) },
  });
  const [blocks, setBlocks] = useState<Block[]>(initialBlocks);
  const blocksRef = useRef<Block[]>(blocks);
  useEffect(() => {
    blocksRef.current = blocks;
  }, [blocks]);
  const [connections, setConnections] = useState<BlockConnection[]>(initialConnections);
  const [members, setMembers] = useState<BoardMember[]>(initialMembers);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [toolMode, setToolMode] = useState<CanvasToolMode>("select");
  const [savingState, setSavingState] = useState<"idle" | "saving" | "saved">("idle");
  const [toast, setToast] = useState<{ msg: string; tone: "info" | "error" } | null>(null);
  const [collaborators, setCollaborators] = useState<CollaboratorPresence[]>([]);

  // Undo / Redo history stack
  const [history, setHistory] = useState<Block[][]>([]);
  const [future, setFuture] = useState<Block[][]>([]);

  // Modals
  const [importOpen, setImportOpen] = useState(false);
  const [importTab, setImportTab] = useState<ImportTab>("upload");
  const [assetsOpen, setAssetsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [presentOpen, setPresentOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const notify = useCallback((msg: string, tone: "info" | "error" = "info") => {
    setToast({ msg, tone });
    setTimeout(() => setToast((curr) => (curr?.msg === msg ? null : curr)), 3200);
  }, []);

  const pushHistory = useCallback((snapshot: Block[]) => {
    setHistory((h) => [...h.slice(-49), snapshot]);
    setFuture([]);
  }, []);

  const myColor = useMemo(
    () =>
      CURSOR_COLORS[
        currentUser.id.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0) %
          CURSOR_COLORS.length
      ],
    [currentUser.id]
  );

  // Supabase Realtime channel (blocks, connections, presence, live cursors)
  useEffect(() => {
    const channel = supabase.channel(`board:${board.id}`, {
      config: { presence: { key: currentUser.id } },
    });

    channel
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "blocks", filter: `board_id=eq.${board.id}` },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const row = payload.new as Block;
            setBlocks((prev) =>
              prev.some((b) => b.id === row.id) ? prev : [...prev, row]
            );
          } else if (payload.eventType === "UPDATE") {
            const row = payload.new as Block;
            setBlocks((prev) => prev.map((b) => (b.id === row.id ? row : b)));
          } else if (payload.eventType === "DELETE") {
            const old = payload.old as { id: string };
            setBlocks((prev) => prev.filter((b) => b.id !== old.id));
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "block_connections",
          filter: `board_id=eq.${board.id}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const row = payload.new as BlockConnection;
            setConnections((prev) =>
              prev.some((c) => c.id === row.id) ? prev : [...prev, row]
            );
          } else if (payload.eventType === "DELETE") {
            const old = payload.old as { id: string };
            setConnections((prev) => prev.filter((c) => c.id !== old.id));
          }
        }
      )
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<CollaboratorPresence>();
        const list: CollaboratorPresence[] = [];
        Object.values(state).forEach((entries) => {
          const first = entries[0];
          if (first && first.userId !== currentUser.id) {
            list.push(first);
          }
        });
        setCollaborators(list);
      })
      .on("broadcast", { event: "cursor" }, ({ payload }) => {
        if (!payload || payload.userId === currentUser.id) return;
        setCollaborators((prev) => {
          const exists = prev.some((c) => c.userId === payload.userId);
          if (!exists) return [...prev, payload as CollaboratorPresence];
          return prev.map((c) =>
            c.userId === payload.userId
              ? { ...c, x: payload.x, y: payload.y }
              : c
          );
        });
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            userId: currentUser.id,
            name: currentUser.name,
            color: myColor,
          });
        }
      });

    channelRef.current = channel;
    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [board.id, currentUser.id, currentUser.name, myColor, supabase]);

  const handleCursorBroadcast = useCallback(
    (x: number, y: number) => {
      const now = Date.now();
      if (!channelRef.current || now - lastCursorSentRef.current < 120) return;
      lastCursorSentRef.current = now;
      channelRef.current.send({
        type: "broadcast",
        event: "cursor",
        payload: {
          userId: currentUser.id,
          name: currentUser.name,
          color: myColor,
          x,
          y,
        },
      });
    },
    [currentUser.id, currentUser.name, myColor]
  );

  // Upload helper -> `/api/upload` (Supabase Storage `ag-assets`)
  const uploadFile = useCallback(
    async (file: File, sourceType = "upload") => {
      const form = new FormData();
      form.append("file", file);
      form.append("boardId", board.id);
      form.append("sourceType", sourceType);
      try {
        const res = await fetch("/api/upload", { method: "POST", body: form });
        const data = await res.json();
        if (!res.ok) {
          notify(data.error || "Upload failed.", "error");
          return null;
        }
        return { publicUrl: data.publicUrl as string, assetId: data.asset?.id as string | undefined };
      } catch {
        notify("Upload failed. Check your connection.", "error");
        return null;
      }
    },
    [board.id, notify]
  );

  const createBlock = useCallback(
    async (
      type: BlockType,
      x?: number,
      y?: number,
      contentOverride?: Record<string, unknown>,
      isUnsorted = false
    ) => {
      if (readOnly) return;
      const size = DEFAULT_SIZES[type];
      const maxZ = blocks.reduce((m, b) => Math.max(m, b.z_index), 1);
      const offset = (blocks.length % 6) * 26;
      const content_json = { ...defaultContentForType(type), ...(contentOverride || {}) };

      if (type === "frame") {
        const frameCount = blocks.filter((b) => b.type === "frame" && !b.is_deleted).length;
        content_json.order = frameCount + 1;
      }

      const payload = {
        board_id: board.id,
        type,
        x: x ?? 180 + offset,
        y: y ?? 120 + offset,
        width: size.w,
        height: size.h,
        z_index: type === "frame" ? 0 : maxZ + 1,
        is_unsorted: isUnsorted,
        is_published: type === "frame",
        is_deleted: false,
        content_json,
        style_json: {},
        created_by: currentUser.id,
      };

      setSavingState("saving");
      const { data, error } = await supabase
        .from("blocks")
        .insert(payload)
        .select("*")
        .single();

      setSavingState("saved");
      if (error || !data) {
        notify(error?.message || "Failed to add block.", "error");
        return;
      }
      pushHistory(blocks);
      setBlocks((prev) => (prev.some((b) => b.id === data.id) ? prev : [...prev, data as Block]));
      setSelectedIds([data.id]);
    },
    [blocks, board.id, currentUser.id, notify, pushHistory, readOnly, supabase]
  );

  const handleUpdateContent = useCallback(
    (blockId: string, patch: Record<string, unknown>) => {
      if (readOnly) return;
      const target = blocksRef.current.find((b) => b.id === blockId);
      if (!target) return;
      const nextContent = { ...target.content_json, ...patch };
      blocksRef.current = blocksRef.current.map((b) =>
        b.id === blockId ? { ...b, content_json: nextContent } : b
      );
      setBlocks(blocksRef.current);

      const existingTimer = contentTimersRef.current.get(blockId);
      if (existingTimer) clearTimeout(existingTimer);
      const timer = setTimeout(async () => {
        const latest = blocksRef.current.find((b) => b.id === blockId);
        if (!latest) return;
        setSavingState("saving");
        const { error } = await supabase
          .from("blocks")
          .update({ content_json: latest.content_json })
          .eq("id", blockId);
        if (error) notify(error.message, "error");
        setSavingState("saved");
      }, 350);
      contentTimersRef.current.set(blockId, timer);
    },
    [notify, readOnly, supabase]
  );

  const handleMoveBlocks = useCallback(
    (updates: { id: string; x: number; y: number }[], commit: boolean) => {
      if (readOnly) return;
      const map = new Map(updates.map((u) => [u.id, u]));
      setBlocks((prev) =>
        prev.map((b) => {
          const u = map.get(b.id);
          return u ? { ...b, x: u.x, y: u.y } : b;
        })
      );
      if (commit) {
        setSavingState("saving");
        Promise.all(
          updates.map((u) =>
            supabase.from("blocks").update({ x: u.x, y: u.y }).eq("id", u.id)
          )
        ).then((results) => {
          const err = results.find((r) => r.error)?.error;
          if (err) notify(err.message, "error");
          setSavingState("saved");
        });
      }
    },
    [notify, readOnly, supabase]
  );

  const handleResizeBlock = useCallback(
    (id: string, x: number, y: number, width: number, height: number, commit: boolean) => {
      if (readOnly) return;
      setBlocks((prev) =>
        prev.map((b) => (b.id === id ? { ...b, x, y, width, height } : b))
      );
      if (commit) {
        setSavingState("saving");
        supabase
          .from("blocks")
          .update({ x, y, width, height })
          .eq("id", id)
          .then(({ error }) => {
            if (error) notify(error.message, "error");
            setSavingState("saved");
          });
      }
    },
    [notify, readOnly, supabase]
  );

  const handleTogglePublished = useCallback(
    async (blockId: string) => {
      const target = blocks.find((b) => b.id === blockId);
      if (!target) return;
      const next = !target.is_published;
      setBlocks((prev) =>
        prev.map((b) => (b.id === blockId ? { ...b, is_published: next } : b))
      );
      await supabase.from("blocks").update({ is_published: next }).eq("id", blockId);
    },
    [blocks, supabase]
  );

  const handleSpawnSwatches = useCallback(
    async (sourceBlock: Block, swatches: ExtractedSwatch[]) => {
      const maxZ = blocks.reduce((m, b) => Math.max(m, b.z_index), 1);
      const startX = sourceBlock.x + sourceBlock.width + 24;
      const rows = swatches.map((sw, idx) => ({
        board_id: board.id,
        type: "swatch" as const,
        x: startX,
        y: sourceBlock.y + idx * 175,
        width: 170,
        height: 162,
        z_index: maxZ + 1 + idx,
        is_unsorted: false,
        is_published: false,
        is_deleted: false,
        content_json: { name: sw.name, hex: sw.hex, notes: "Extracted palette" },
        style_json: {},
        created_by: currentUser.id,
      }));
      const { data } = await supabase.from("blocks").insert(rows).select("*");
      if (data) {
        setBlocks((prev) => [...prev, ...(data as Block[])]);
      }
    },
    [blocks, board.id, currentUser.id, supabase]
  );

  const handleOpenSubboard = useCallback(
    async (childBoardId: string | undefined, blockId: string, title: string) => {
      if (childBoardId) {
        router.push(`/board/${childBoardId}`);
        return;
      }
      if (readOnly) return;
      const res = await fetch("/api/boards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          templateType: "blank",
          parentBoardId: board.id,
        }),
      });
      const data = await res.json();
      if (res.ok && data.board?.id) {
        const target = blocksRef.current.find((b) => b.id === blockId);
        const nextContent = { ...(target?.content_json || {}), childBoardId: data.board.id };
        await supabase.from("blocks").update({ content_json: nextContent }).eq("id", blockId);
        router.push(`/board/${data.board.id}`);
      } else {
        notify(data.error || "Could not open sub-board.", "error");
      }
    },
    [board.id, notify, readOnly, router, supabase]
  );

  const handleCreateConnection = useCallback(
    async (fromId: string, toId: string) => {
      const { data } = await supabase
        .from("block_connections")
        .insert({ board_id: board.id, from_block_id: fromId, to_block_id: toId })
        .select("*")
        .single();
      if (data) {
        setConnections((prev) => [...prev, data as BlockConnection]);
      }
      setToolMode("select");
    },
    [board.id, supabase]
  );

  const handleDeleteConnection = useCallback(
    async (id: string) => {
      setConnections((prev) => prev.filter((c) => c.id !== id));
      await supabase.from("block_connections").delete().eq("id", id);
    },
    [supabase]
  );

  const handleLayerAction = useCallback(
    async (action: "front" | "forward" | "backward" | "back") => {
      if (!selectedIds.length) return;
      const maxZ = blocks.reduce((m, b) => Math.max(m, b.z_index), 1);
      const minZ = blocks.reduce((m, b) => Math.min(m, b.z_index), 1);
      const updates: { id: string; z_index: number }[] = [];

      setBlocks((prev) =>
        prev.map((b) => {
          if (!selectedIds.includes(b.id)) return b;
          const nextZ =
            action === "front"
              ? maxZ + 1
              : action === "forward"
                ? b.z_index + 1
                : action === "backward"
                  ? Math.max(0, b.z_index - 1)
                  : Math.max(0, minZ - 1);
          updates.push({ id: b.id, z_index: nextZ });
          return { ...b, z_index: nextZ };
        })
      );

      await Promise.all(
        updates.map((u) =>
          supabase.from("blocks").update({ z_index: u.z_index }).eq("id", u.id)
        )
      );
    },
    [blocks, selectedIds, supabase]
  );

  const handleDeleteSelected = useCallback(async () => {
    if (!selectedIds.length || readOnly) return;
    pushHistory(blocks);
    const ids = [...selectedIds];
    setBlocks((prev) =>
      prev.map((b) => (ids.includes(b.id) ? { ...b, is_deleted: true } : b))
    );
    setSelectedIds([]);
    await supabase.from("blocks").update({ is_deleted: true }).in("id", ids);
    notify("Moved to Trash.");
  }, [blocks, notify, pushHistory, readOnly, selectedIds, supabase]);

  const handleDuplicateSelected = useCallback(async () => {
    if (!selectedIds.length || readOnly) return;
    const copies = blocks
      .filter((b) => selectedIds.includes(b.id))
      .map((b) => ({
        board_id: board.id,
        type: b.type,
        x: b.x + 24,
        y: b.y + 24,
        width: b.width,
        height: b.height,
        z_index: b.z_index + 1,
        is_unsorted: false,
        is_published: b.is_published,
        is_deleted: false,
        content_json: b.content_json,
        style_json: b.style_json,
        created_by: currentUser.id,
      }));
    const { data } = await supabase.from("blocks").insert(copies).select("*");
    if (data) {
      setBlocks((prev) => [...prev, ...(data as Block[])]);
      setSelectedIds(data.map((d) => d.id));
    }
  }, [blocks, board.id, currentUser.id, readOnly, selectedIds, supabase]);

  const handleMoveSelectedToUnsorted = useCallback(async () => {
    if (!selectedIds.length || readOnly) return;
    const ids = [...selectedIds];
    setBlocks((prev) =>
      prev.map((b) => (ids.includes(b.id) ? { ...b, is_unsorted: true } : b))
    );
    setSelectedIds([]);
    await supabase.from("blocks").update({ is_unsorted: true }).in("id", ids);
    notify("Moved to Unsorted Tray.");
  }, [notify, readOnly, selectedIds, supabase]);

  const syncSnapshotToDb = useCallback(
    async (prevBlocks: Block[], nextBlocks: Block[]) => {
      const prevMap = new Map(prevBlocks.map((b) => [b.id, b]));
      const changed = nextBlocks.filter((nb) => {
        const pb = prevMap.get(nb.id);
        return (
          pb &&
          (pb.x !== nb.x ||
            pb.y !== nb.y ||
            pb.width !== nb.width ||
            pb.height !== nb.height ||
            pb.z_index !== nb.z_index ||
            pb.is_deleted !== nb.is_deleted ||
            pb.is_unsorted !== nb.is_unsorted)
        );
      });
      if (changed.length === 0) return;
      await Promise.all(
        changed.map((b) =>
          supabase
            .from("blocks")
            .update({
              x: b.x,
              y: b.y,
              width: b.width,
              height: b.height,
              z_index: b.z_index,
              is_deleted: b.is_deleted,
              is_unsorted: b.is_unsorted,
            })
            .eq("id", b.id)
        )
      );
    },
    [supabase]
  );

  const handleUndo = useCallback(() => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setFuture((f) => [blocks, ...f]);
    setHistory((h) => h.slice(0, -1));
    setBlocks(previous);
    void syncSnapshotToDb(blocks, previous);
  }, [blocks, history, syncSnapshotToDb]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setHistory((h) => [...h, blocks]);
    setFuture((f) => f.slice(1));
    setBlocks(next);
    void syncSnapshotToDb(blocks, next);
  }, [blocks, future, syncSnapshotToDb]);

  // Global keyboard shortcuts & clipboard image paste (Cmd/Ctrl+V)
  useEffect(() => {
    if (readOnly) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
        return;
      }
      if (inInput) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedIds.length > 0) {
          e.preventDefault();
          handleDeleteSelected();
        }
      }
    };

    const onPaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (!file) continue;
          e.preventDefault();
          notify("Uploading pasted image to ag-assets...");
          const uploaded = await uploadFile(file, "paste");
          if (uploaded) {
            createBlock("image", undefined, undefined, {
              url: uploaded.publicUrl,
              assetId: uploaded.assetId,
            });
          }
          break;
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("paste", onPaste);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("paste", onPaste);
    };
  }, [createBlock, handleDeleteSelected, handleRedo, handleUndo, notify, readOnly, selectedIds.length, uploadFile]);

  const updateBoardApi = useCallback(
    async (patch: Record<string, unknown>): Promise<boolean> => {
      const res = await fetch(`/api/boards/${board.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Failed to update board.", "error");
        return false;
      }
      setBoard(data.board as Board);
      return true;
    },
    [board.id, notify]
  );

  const handleDropFiles = useCallback(
    async (files: File[], x: number, y: number) => {
      for (const file of files) {
        notify(`Uploading ${file.name}...`);
        const uploaded = await uploadFile(file, "upload");
        if (!uploaded) continue;
        if (file.type.startsWith("image/")) {
          await createBlock("image", x, y, {
            url: uploaded.publicUrl,
            assetId: uploaded.assetId,
          });
        } else {
          await createBlock("file", x, y, {
            url: uploaded.publicUrl,
            filename: file.name,
            mimeType: file.type,
            sizeBytes: file.size,
          });
        }
      }
    },
    [createBlock, notify, uploadFile]
  );

  const unsortedItems = blocks.filter((b) => b.is_unsorted && !b.is_deleted);
  const deletedItems = blocks.filter((b) => b.is_deleted);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#F4F4F5]">
      <input
        ref={fileUploadRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            handleDropFiles(Array.from(e.target.files), 220, 140);
          }
          e.target.value = "";
        }}
      />

      <TopHeaderBar
        title={board.title}
        breadcrumbs={breadcrumbs}
        settings={board.settings_json}
        collaborators={collaborators}
        canUndo={history.length > 0}
        canRedo={future.length > 0}
        savingState={savingState}
        readOnly={readOnly}
        onRenameTitle={(next) => updateBoardApi({ title: next })}
        onUpdateSettings={(patch) => {
          const next = { ...board.settings_json, ...patch };
          setBoard((prev) => ({ ...prev, settings_json: next }));
          if (!readOnly) updateBoardApi({ settings_json: next });
        }}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onOpenShare={() => setShareOpen(true)}
        onOpenPresent={() => setPresentOpen(true)}
        onOpenExport={() => setExportOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <div className="relative flex flex-1 overflow-hidden">
        <LeftToolRail
          toolMode={toolMode}
          trashCount={deletedItems.length}
          readOnly={readOnly}
          onSetToolMode={setToolMode}
          onAddBlock={(type) => createBlock(type)}
          onOpenImport={(tab = "upload") => {
            setImportTab(tab);
            setImportOpen(true);
          }}
          onOpenAssets={() => setAssetsOpen(true)}
          onOpenUploadFile={() => fileUploadRef.current?.click()}
          onOpenTrash={() => setTrashOpen(true)}
        />

        <SpatialCanvas
          boardId={board.id}
          blocks={blocks}
          connections={connections}
          collaborators={collaborators}
          selectedIds={selectedIds}
          toolMode={toolMode}
          settings={board.settings_json}
          readOnly={readOnly}
          canvasExportRef={canvasExportRef}
          onSelectIds={setSelectedIds}
          onBeforeMutate={() => pushHistory(blocksRef.current)}
          onMoveBlocks={handleMoveBlocks}
          onResizeBlock={handleResizeBlock}
          onUpdateContent={handleUpdateContent}
          onTogglePublished={handleTogglePublished}
          onUploadFile={uploadFile}
          onSpawnSwatches={handleSpawnSwatches}
          onOpenSubboard={handleOpenSubboard}
          onCreateConnection={handleCreateConnection}
          onDeleteConnection={handleDeleteConnection}
          onFinishDrawing={(pathData, bounds) => {
            createBlock("drawing", bounds.x, bounds.y, {
              pathData,
              stroke: "#18181B",
              strokeWidth: 2.5,
              viewBox: bounds.viewBox,
            });
            setToolMode("select");
          }}
          onDropBlockType={(type, x, y) => createBlock(type, x, y)}
          onDropFiles={handleDropFiles}
          onLayerAction={handleLayerAction}
          onDuplicateSelected={handleDuplicateSelected}
          onMoveSelectedToUnsorted={handleMoveSelectedToUnsorted}
          onDeleteSelected={handleDeleteSelected}
          onCursorBroadcast={handleCursorBroadcast}
          onNotify={notify}
        />

        <UnsortedTray
          items={unsortedItems}
          readOnly={readOnly}
          onPlaceOnCanvas={async (id) => {
            setBlocks((prev) =>
              prev.map((b) => (b.id === id ? { ...b, is_unsorted: false } : b))
            );
            await supabase.from("blocks").update({ is_unsorted: false }).eq("id", id);
          }}
          onDelete={async (id) => {
            setBlocks((prev) =>
              prev.map((b) => (b.id === id ? { ...b, is_deleted: true } : b))
            );
            await supabase.from("blocks").update({ is_deleted: true }).eq("id", id);
          }}
        />
      </div>

      {/* Drawers & Modals */}
      <ImportDrawer
        open={importOpen}
        initialTab={importTab}
        boardId={board.id}
        onClose={() => setImportOpen(false)}
        onInsertImage={(url, caption, attribution, assetId) =>
          createBlock("image", undefined, undefined, { url, caption, attribution, assetId })
        }
        onInsertLink={(data) => createBlock("link", undefined, undefined, data)}
        onUploadFile={(f) => uploadFile(f, "upload")}
        onNotify={notify}
      />

      <AssetLibraryModal
        open={assetsOpen}
        boardId={board.id}
        onClose={() => setAssetsOpen(false)}
        onInsertAsset={(asset) => {
          if (asset.mime_type.startsWith("image/")) {
            createBlock("image", undefined, undefined, {
              url: asset.public_url,
              assetId: asset.id,
            });
          } else {
            const filename =
              asset.storage_path.split("/").pop()?.replace(/^\d+-/, "") || "file";
            createBlock("file", undefined, undefined, {
              url: asset.public_url,
              filename,
              mimeType: asset.mime_type,
              sizeBytes: asset.size_bytes,
            });
          }
        }}
        onNotify={notify}
      />

      <ShareModal
        open={shareOpen}
        board={board}
        members={members}
        onClose={() => setShareOpen(false)}
        onUpdateBoard={updateBoardApi}
        onMembersChange={setMembers}
        onNotify={notify}
      />

      <PresentMode
        open={presentOpen}
        boardTitle={board.title}
        blocks={blocks}
        onClose={() => setPresentOpen(false)}
      />

      <ExportModal
        open={exportOpen}
        boardTitle={board.title}
        blocks={blocks}
        canvasExportRef={canvasExportRef}
        onClose={() => setExportOpen(false)}
        onNotify={notify}
      />

      <TrashModal
        open={trashOpen}
        deletedBlocks={deletedItems}
        onClose={() => setTrashOpen(false)}
        onRestore={async (id) => {
          setBlocks((prev) =>
            prev.map((b) => (b.id === id ? { ...b, is_deleted: false } : b))
          );
          await supabase.from("blocks").update({ is_deleted: false }).eq("id", id);
        }}
        onPermanentDelete={async (id) => {
          setBlocks((prev) => prev.filter((b) => b.id !== id));
          await supabase.from("blocks").delete().eq("id", id);
        }}
        onEmptyTrash={async () => {
          const ids = deletedItems.map((b) => b.id);
          setBlocks((prev) => prev.filter((b) => !ids.includes(b.id)));
          if (ids.length > 0) {
            await supabase.from("blocks").delete().in("id", ids);
          }
        }}
      />

      <SearchModal
        open={searchOpen}
        blocks={blocks}
        onClose={() => setSearchOpen(false)}
        onJumpToBlock={(id) => setSelectedIds([id])}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onNotify={notify}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 left-1/2 z-[120] -translate-x-1/2 rounded-full px-4 py-2 text-xs font-medium shadow-floating ${
            toast.tone === "error"
              ? "bg-red-600 text-white"
              : "bg-[#18181B] text-white"
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
