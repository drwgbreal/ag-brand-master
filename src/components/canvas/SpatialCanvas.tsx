"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Copy,
  Inbox,
  Minus,
  Plus,
  Trash2,
} from "lucide-react";
import type {
  Block,
  BlockConnection,
  BlockType,
  BoardSettings,
  CollaboratorPresence,
} from "@/types/ag";
import type { ExtractedSwatch } from "@/lib/color-extract";
import BlockRenderer from "@/components/blocks/BlockRenderer";
import type { CanvasToolMode } from "./LeftToolRail";
import { cn } from "@/lib/utils";

interface SpatialCanvasProps {
  boardId: string;
  blocks: Block[];
  connections: BlockConnection[];
  collaborators: CollaboratorPresence[];
  selectedIds: string[];
  toolMode: CanvasToolMode;
  settings: BoardSettings;
  readOnly: boolean;
  canvasExportRef: React.RefObject<HTMLDivElement | null>;
  onSelectIds: (ids: string[]) => void;
  onBeforeMutate: () => void;
  onMoveBlocks: (updates: { id: string; x: number; y: number }[], commit: boolean) => void;
  onResizeBlock: (
    id: string,
    x: number,
    y: number,
    width: number,
    height: number,
    commit: boolean
  ) => void;
  onUpdateContent: (blockId: string, patch: Record<string, unknown>) => void;
  onTogglePublished: (blockId: string) => void;
  onUploadFile: (file: File) => Promise<{ publicUrl: string; assetId?: string } | null>;
  onSpawnSwatches: (sourceBlock: Block, swatches: ExtractedSwatch[]) => void;
  onOpenSubboard: (childBoardId: string | undefined, blockId: string, title: string) => void;
  onCreateConnection: (fromId: string, toId: string) => void;
  onDeleteConnection: (id: string) => void;
  onFinishDrawing: (pathData: string, bounds: { x: number; y: number; width: number; height: number; viewBox: string }) => void;
  onDropBlockType: (type: BlockType, x: number, y: number) => void;
  onDropFiles: (files: File[], x: number, y: number) => void;
  onLayerAction: (action: "front" | "forward" | "backward" | "back") => void;
  onDuplicateSelected: () => void;
  onMoveSelectedToUnsorted: () => void;
  onDeleteSelected: () => void;
  onCursorBroadcast: (x: number, y: number) => void;
  onNotify: (msg: string, tone?: "info" | "error") => void;
}

type InteractionState =
  | { kind: "none" }
  | { kind: "pan"; startClientX: number; startClientY: number; originX: number; originY: number }
  | {
      kind: "move";
      startClientX: number;
      startClientY: number;
      origins: { id: string; x: number; y: number }[];
    }
  | {
      kind: "resize";
      id: string;
      handle: "se" | "sw" | "ne" | "nw";
      startClientX: number;
      startClientY: number;
      origX: number;
      origY: number;
      origW: number;
      origH: number;
    }
  | { kind: "marquee"; startX: number; startY: number; currX: number; currY: number }
  | { kind: "draw"; points: { x: number; y: number }[] };

export default function SpatialCanvas({
  blocks,
  connections,
  collaborators,
  selectedIds,
  toolMode,
  settings,
  readOnly,
  canvasExportRef,
  onSelectIds,
  onBeforeMutate,
  onMoveBlocks,
  onResizeBlock,
  onUpdateContent,
  onTogglePublished,
  onUploadFile,
  onSpawnSwatches,
  onOpenSubboard,
  onCreateConnection,
  onDeleteConnection,
  onFinishDrawing,
  onDropBlockType,
  onDropFiles,
  onLayerAction,
  onDuplicateSelected,
  onMoveSelectedToUnsorted,
  onDeleteSelected,
  onCursorBroadcast,
  onNotify,
}: SpatialCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pan, setPan] = useState({ x: 40, y: 20 });
  const [zoom, setZoom] = useState(1);
  const [spaceDown, setSpaceDown] = useState(false);
  const [interaction, setInteraction] = useState<InteractionState>({ kind: "none" });
  const [connectFromId, setConnectFromId] = useState<string | null>(null);

  const visibleBlocks = useMemo(
    () =>
      blocks.filter((b) => {
        if (b.is_deleted || b.is_unsorted) return false;
        if (settings.hidePrivateFrames && b.type === "frame" && !b.is_published) return false;
        return true;
      }),
    [blocks, settings.hidePrivateFrames]
  );

  const sortedBlocks = useMemo(
    () => [...visibleBlocks].sort((a, b) => a.z_index - b.z_index),
    [visibleBlocks]
  );

  const allSwatches = useMemo(
    () =>
      visibleBlocks
        .filter((b) => b.type === "swatch")
        .map((b) => ({
          id: b.id,
          name: String((b.content_json as { name?: string }).name || "Color"),
          hex: String((b.content_json as { hex?: string }).hex || "#CCCED2"),
        })),
    [visibleBlocks]
  );

  const activeTypo = useMemo(
    () =>
      visibleBlocks.find((b) => b.type === "typography")?.content_json as
        | { headingFont?: string; bodyFont?: string }
        | undefined,
    [visibleBlocks]
  );

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        setSpaceDown(true);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "Space") setSpaceDown(false);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  function screenToCanvas(clientX: number, clientY: number) {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom,
    };
  }

  function snap(val: number): number {
    return settings.snapToGrid ? Math.round(val / 20) * 20 : Math.round(val);
  }

  function handleCanvasPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button === 1 || spaceDown) {
      e.preventDefault();
      setInteraction({
        kind: "pan",
        startClientX: e.clientX,
        startClientY: e.clientY,
        originX: pan.x,
        originY: pan.y,
      });
      return;
    }

    if (toolMode === "draw" && !readOnly) {
      e.preventDefault();
      window.getSelection()?.removeAllRanges();
      const pt = screenToCanvas(e.clientX, e.clientY);
      setInteraction({ kind: "draw", points: [pt] });
      return;
    }

    if (e.target === e.currentTarget || (e.target as HTMLElement).dataset.canvasBg === "true") {
      e.preventDefault();
      window.getSelection()?.removeAllRanges();
      onSelectIds([]);
      setConnectFromId(null);
      const pt = screenToCanvas(e.clientX, e.clientY);
      setInteraction({
        kind: "marquee",
        startX: pt.x,
        startY: pt.y,
        currX: pt.x,
        currY: pt.y,
      });
    }
  }

  function handleBlockPointerDown(e: React.PointerEvent, block: Block) {
    if (e.button === 1 || spaceDown) {
      handleCanvasPointerDown(e as unknown as React.PointerEvent<HTMLDivElement>);
      return;
    }

    e.stopPropagation();

    if (toolMode === "connect" && !readOnly) {
      if (!connectFromId) {
        setConnectFromId(block.id);
      } else if (connectFromId !== block.id) {
        onCreateConnection(connectFromId, block.id);
        setConnectFromId(null);
      } else {
        setConnectFromId(null);
      }
      return;
    }

    const isSelected = selectedIds.includes(block.id);
    const nextSelected = e.shiftKey
      ? isSelected
        ? selectedIds.filter((id) => id !== block.id)
        : [...selectedIds, block.id]
      : isSelected
        ? selectedIds
        : [block.id];

    onSelectIds(nextSelected);

    const frameLocked =
      block.type === "frame" && Boolean((block.content_json as { locked?: boolean }).locked);
    if (readOnly || settings.lockLayout || frameLocked) return;

    const origins = visibleBlocks
      .filter((b) => nextSelected.includes(b.id))
      .map((b) => ({ id: b.id, x: b.x, y: b.y }));

    onBeforeMutate();
    setInteraction({
      kind: "move",
      startClientX: e.clientX,
      startClientY: e.clientY,
      origins,
    });
  }

  function handleResizePointerDown(
    e: React.PointerEvent,
    block: Block,
    handle: "se" | "sw" | "ne" | "nw"
  ) {
    e.preventDefault();
    e.stopPropagation();
    if (readOnly || settings.lockLayout) return;
    onBeforeMutate();
    setInteraction({
      kind: "resize",
      id: block.id,
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: block.x,
      origY: block.y,
      origW: block.width,
      origH: block.height,
    });
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const pt = screenToCanvas(e.clientX, e.clientY);
    onCursorBroadcast(pt.x, pt.y);

    if (interaction.kind === "pan") {
      setPan({
        x: interaction.originX + (e.clientX - interaction.startClientX),
        y: interaction.originY + (e.clientY - interaction.startClientY),
      });
    } else if (interaction.kind === "move") {
      const dx = (e.clientX - interaction.startClientX) / zoom;
      const dy = (e.clientY - interaction.startClientY) / zoom;
      onMoveBlocks(
        interaction.origins.map((o) => ({
          id: o.id,
          x: snap(o.x + dx),
          y: snap(o.y + dy),
        })),
        false
      );
    } else if (interaction.kind === "resize") {
      const dx = (e.clientX - interaction.startClientX) / zoom;
      const dy = (e.clientY - interaction.startClientY) / zoom;
      const isEast = interaction.handle.includes("e");
      const isSouth = interaction.handle.includes("s");
      const rawW = interaction.origW + (isEast ? dx : -dx);
      const rawH = interaction.origH + (isSouth ? dy : -dy);
      const width = Math.max(96, snap(rawW));
      const height = Math.max(64, snap(rawH));
      const x = isEast ? interaction.origX : interaction.origX + (interaction.origW - width);
      const y = isSouth ? interaction.origY : interaction.origY + (interaction.origH - height);
      onResizeBlock(interaction.id, x, y, width, height, false);
    } else if (interaction.kind === "marquee") {
      setInteraction({ ...interaction, currX: pt.x, currY: pt.y });
    } else if (interaction.kind === "draw") {
      setInteraction({ ...interaction, points: [...interaction.points, pt] });
    }
  }

  function handlePointerUp() {
    if (interaction.kind === "move") {
      const moved = visibleBlocks
        .filter((b) => interaction.origins.some((o) => o.id === b.id))
        .map((b) => ({ id: b.id, x: b.x, y: b.y }));
      onMoveBlocks(moved, true);
    } else if (interaction.kind === "resize") {
      const target = visibleBlocks.find((b) => b.id === interaction.id);
      if (target) onResizeBlock(target.id, target.x, target.y, target.width, target.height, true);
    } else if (interaction.kind === "marquee") {
      const minX = Math.min(interaction.startX, interaction.currX);
      const maxX = Math.max(interaction.startX, interaction.currX);
      const minY = Math.min(interaction.startY, interaction.currY);
      const maxY = Math.max(interaction.startY, interaction.currY);
      if (maxX - minX > 8 && maxY - minY > 8) {
        const hitIds = visibleBlocks
          .filter(
            (b) =>
              b.x + b.width > minX &&
              b.x < maxX &&
              b.y + b.height > minY &&
              b.y < maxY
          )
          .map((b) => b.id);
        onSelectIds(hitIds);
      }
    } else if (interaction.kind === "draw" && interaction.points.length > 2) {
      const xs = interaction.points.map((p) => p.x);
      const ys = interaction.points.map((p) => p.y);
      const minX = Math.min(...xs) - 8;
      const minY = Math.min(...ys) - 8;
      const maxX = Math.max(...xs) + 8;
      const maxY = Math.max(...ys) + 8;
      const width = Math.max(40, maxX - minX);
      const height = Math.max(40, maxY - minY);
      const pathData = interaction.points
        .map((p, i) => `${i === 0 ? "M" : "L"} ${(p.x - minX).toFixed(1)} ${(p.y - minY).toFixed(1)}`)
        .join(" ");
      onFinishDrawing(pathData, {
        x: minX,
        y: minY,
        width,
        height,
        viewBox: `0 0 ${width.toFixed(0)} ${height.toFixed(0)}`,
      });
    }

    setInteraction({ kind: "none" });
  }

  const pointerUpRef = useRef(handlePointerUp);
  pointerUpRef.current = handlePointerUp;

  useEffect(() => {
    if (interaction.kind === "none") return;
    const onWinUp = () => pointerUpRef.current();
    window.addEventListener("pointerup", onWinUp);
    return () => window.removeEventListener("pointerup", onWinUp);
  }, [interaction.kind]);

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.08 : 0.08;
      setZoom((z) => Number(Math.max(0.25, Math.min(2.5, z + delta)).toFixed(2)));
    } else {
      setPan((p) => ({ x: p.x - e.deltaX, y: p.y - e.deltaY }));
    }
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    if (readOnly) return;
    const pt = screenToCanvas(e.clientX, e.clientY);
    const blockType = e.dataTransfer.getData("application/x-ag-block-type") as BlockType;
    if (blockType) {
      onDropBlockType(blockType, snap(pt.x), snap(pt.y));
      return;
    }
    if (e.dataTransfer.files?.length > 0) {
      onDropFiles(Array.from(e.dataTransfer.files), snap(pt.x), snap(pt.y));
    }
  }

  return (
    <div
      ref={containerRef}
      data-canvas-bg="true"
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onWheel={handleWheel}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
      className={cn(
        "relative flex-1 overflow-hidden bg-[#F4F4F5]",
        interaction.kind !== "none" && "select-none",
        settings.dotGrid && "ag-dot-grid",
        spaceDown && "cursor-grab active:cursor-grabbing",
        toolMode === "draw" && "cursor-crosshair",
        toolMode === "connect" && "cursor-cell"
      )}
      style={{
        backgroundSize: `${24 * zoom}px ${24 * zoom}px`,
        backgroundPosition: `${pan.x}px ${pan.y}px`,
      }}
    >
      {/* Floating Selection Layering Toolbar */}
      {!readOnly && selectedIds.length > 0 && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed left-1/2 top-[66px] z-30 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[#E4E4E7] bg-white px-2.5 py-1 shadow-floating"
        >
          <span className="px-1.5 text-[10px] font-medium text-[#71717A]">
            {selectedIds.length} selected
          </span>
          <span className="h-3.5 w-px bg-[#E4E4E7]" />
          <button
            onClick={() => onLayerAction("front")}
            title="Bring to Front"
            className="rounded p-1 text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
          >
            <ArrowUpToLine className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onLayerAction("forward")}
            title="Bring Forward"
            className="rounded p-1 text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onLayerAction("backward")}
            title="Send Backward"
            className="rounded p-1 text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onLayerAction("back")}
            title="Send to Back"
            className="rounded p-1 text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
          >
            <ArrowDownToLine className="h-3.5 w-3.5" />
          </button>
          <span className="h-3.5 w-px bg-[#E4E4E7]" />
          <button
            onClick={onDuplicateSelected}
            title="Duplicate"
            className="rounded p-1 text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onMoveSelectedToUnsorted}
            title="Move to Unsorted Tray"
            className="rounded p-1 text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
          >
            <Inbox className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onDeleteSelected}
            title="Move to Trash (Delete)"
            className="rounded p-1 text-red-500 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Transform Stage */}
      <div
        ref={canvasExportRef}
        data-canvas-bg="true"
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          transformOrigin: "0 0",
          willChange: "transform",
        }}
        className="absolute left-0 top-0 h-[4000px] w-[4000px]"
      >
        {/* SVG Connections Layer */}
        <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
          <defs>
            <marker
              id="ag-arrow"
              markerWidth="8"
              markerHeight="8"
              refX="6"
              refY="4"
              orient="auto"
            >
              <path d="M0,0 L8,4 L0,8 Z" fill="#71717A" />
            </marker>
          </defs>
          {connections.map((conn) => {
            const from = visibleBlocks.find((b) => b.id === conn.from_block_id);
            const to = visibleBlocks.find((b) => b.id === conn.to_block_id);
            if (!from || !to) return null;
            const x1 = from.x + from.width / 2;
            const y1 = from.y + from.height / 2;
            const x2 = to.x + to.width / 2;
            const y2 = to.y + to.height / 2;
            return (
              <g key={conn.id} className="pointer-events-auto cursor-pointer" onClick={() => !readOnly && onDeleteConnection(conn.id)}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={conn.style_json?.stroke || "#71717A"}
                  strokeWidth={1.75}
                  markerEnd="url(#ag-arrow)"
                />
                {conn.label && (
                  <text
                    x={(x1 + x2) / 2}
                    y={(y1 + y2) / 2 - 6}
                    textAnchor="middle"
                    fill="#52525B"
                    fontSize="11"
                  >
                    {conn.label}
                  </text>
                )}
              </g>
            );
          })}

          {interaction.kind === "draw" && interaction.points.length > 1 && (
            <path
              d={interaction.points
                .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
                .join(" ")}
              fill="none"
              stroke="#18181B"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>

        {/* Spatial Blocks */}
        {sortedBlocks.map((block) => {
            const isSelected = selectedIds.includes(block.id);
            const isConnectStart = connectFromId === block.id;
            return (
              <div
                key={block.id}
                data-block-id={block.id}
                onPointerDown={(e) => handleBlockPointerDown(e, block)}
                style={{
                  position: "absolute",
                  left: block.x,
                  top: block.y,
                  width: block.width,
                  height: block.height,
                  zIndex: block.type === "frame" ? Math.min(block.z_index, 0) : block.z_index + 1,
                }}
                className={cn(
                  "rounded-lg",
                  isSelected && "ring-2 ring-[#18181B] ring-offset-2 ring-offset-[#F4F4F5]",
                  isConnectStart && "ring-2 ring-emerald-500 ring-offset-2"
                )}
              >
                <BlockRenderer
                  block={block}
                  allSwatches={allSwatches}
                  headingFont={activeTypo?.headingFont}
                  bodyFont={activeTypo?.bodyFont}
                  readOnly={readOnly}
                  onUpdateContent={onUpdateContent}
                  onTogglePublished={onTogglePublished}
                  onUploadFile={onUploadFile}
                  onSpawnSwatches={onSpawnSwatches}
                  onOpenSubboard={onOpenSubboard}
                  onNotify={onNotify}
                />

                {/* 4-Corner Resize Handles */}
                {isSelected && !readOnly && !settings.lockLayout && (
                  <>
                    {(["nw", "ne", "sw", "se"] as const).map((handle) => (
                      <div
                        key={handle}
                        onPointerDown={(e) => handleResizePointerDown(e, block, handle)}
                        className={cn(
                          "absolute h-3 w-3 rounded-full border-2 border-[#18181B] bg-white shadow-sm",
                          handle === "nw" && "-left-1.5 -top-1.5 cursor-nwse-resize",
                          handle === "ne" && "-right-1.5 -top-1.5 cursor-nesw-resize",
                          handle === "sw" && "-bottom-1.5 -left-1.5 cursor-nesw-resize",
                          handle === "se" && "-bottom-1.5 -right-1.5 cursor-nwse-resize"
                        )}
                      />
                    ))}
                  </>
                )}
              </div>
            );
          })}

        {/* Marquee Selection Box */}
        {interaction.kind === "marquee" && (
          <div
            style={{
              left: Math.min(interaction.startX, interaction.currX),
              top: Math.min(interaction.startY, interaction.currY),
              width: Math.abs(interaction.currX - interaction.startX),
              height: Math.abs(interaction.currY - interaction.startY),
            }}
            className="pointer-events-none absolute border border-[#18181B] bg-[#18181B]/5"
          />
        )}

        {/* Live Collaborator Cursors */}
        {collaborators.map((c) => {
          if (typeof c.x !== "number" || typeof c.y !== "number") return null;
          return (
            <div
              key={c.userId}
              style={{ left: c.x, top: c.y }}
              className="pointer-events-none absolute z-[9999] flex items-start gap-1"
            >
              <svg width="14" height="16" viewBox="0 0 14 16" fill="none">
                <path
                  d="M1 1L12.5 7.5L6.8 9L4.5 14.5L1 1Z"
                  fill={c.color}
                  stroke="white"
                  strokeWidth="1.2"
                />
              </svg>
              <span
                style={{ backgroundColor: c.color }}
                className="mt-2 rounded-full px-2 py-0.5 text-[10px] font-medium text-white shadow-sm"
              >
                {c.name}
              </span>
            </div>
          );
        })}
      </div>

      {/* Mode Banner */}
      {(toolMode === "connect" || toolMode === "draw") && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-30 -translate-x-1/2 rounded-full bg-[#18181B] px-3.5 py-1.5 text-[11px] font-medium text-white shadow-floating">
          {toolMode === "connect"
            ? connectFromId
              ? "Click a second card to connect"
              : "Click a starting card to draw a connector"
            : "Freehand draw active — click & drag anywhere"}
        </div>
      )}

      {/* Zoom Pill */}
      <div className="fixed bottom-4 right-4 z-30 flex items-center gap-1 rounded-full border border-[#E4E4E7] bg-white px-2 py-1 text-xs text-[#52525B] shadow-card">
        <button
          onClick={() => setZoom((z) => Math.max(0.25, Number((z - 0.1).toFixed(2))))}
          className="rounded-full p-1 hover:bg-[#F4F4F5] hover:text-[#18181B]"
          title="Zoom out"
        >
          <Minus className="h-3 w-3" />
        </button>
        <button
          onClick={() => {
            setZoom(1);
            setPan({ x: 40, y: 20 });
          }}
          className="min-w-[44px] text-center font-mono text-[11px] text-[#18181B]"
          title="Reset view"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.1).toFixed(2))))}
          className="rounded-full p-1 hover:bg-[#F4F4F5] hover:text-[#18181B]"
          title="Zoom in"
        >
          <Plus className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
