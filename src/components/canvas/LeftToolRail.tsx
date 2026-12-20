"use client";

import {
  Camera,
  CheckSquare,
  Columns3,
  FolderOpen,
  FolderPlus,
  Image as ImageIcon,
  ImagePlus,
  Link2,
  MessageSquare,
  MousePointer2,
  Palette,
  Paperclip,
  PenTool,
  Presentation,
  ShieldCheck,
  Spline,
  StickyNote,
  Table2,
  Trash2,
  Type,
} from "lucide-react";
import type { BlockType } from "@/types/ag";
import { cn } from "@/lib/utils";

export type CanvasToolMode = "select" | "connect" | "draw";

interface LeftToolRailProps {
  toolMode: CanvasToolMode;
  trashCount: number;
  readOnly: boolean;
  onSetToolMode: (mode: CanvasToolMode) => void;
  onAddBlock: (type: BlockType) => void;
  onOpenImport: (tab?: "upload" | "url" | "arena" | "unsplash" | "pinterest") => void;
  onOpenAssets: () => void;
  onOpenUploadFile: () => void;
  onOpenTrash: () => void;
}

interface ToolButtonProps {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  badge?: number;
  onClick: () => void;
  draggableType?: BlockType;
}

function ToolButton({
  icon,
  label,
  active,
  badge,
  onClick,
  draggableType,
}: ToolButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      draggable={Boolean(draggableType)}
      onDragStart={(e) => {
        if (draggableType) {
          e.dataTransfer.setData("application/x-ag-block-type", draggableType);
          e.dataTransfer.effectAllowed = "copy";
        }
      }}
      title={label}
      className={cn(
        "group relative flex w-full flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[9px] font-medium transition",
        active
          ? "bg-[#18181B] text-white shadow-sm"
          : "text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
      )}
    >
      {icon}
      <span className="max-w-[54px] truncate leading-none">{label}</span>
      {typeof badge === "number" && badge > 0 && (
        <span className="absolute right-1 top-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-[#18181B] px-1 text-[8px] text-white">
          {badge}
        </span>
      )}
    </button>
  );
}

export default function LeftToolRail({
  toolMode,
  trashCount,
  readOnly,
  onSetToolMode,
  onAddBlock,
  onOpenImport,
  onOpenAssets,
  onOpenUploadFile,
  onOpenTrash,
}: LeftToolRailProps) {
  if (readOnly) return null;

  return (
    <aside className="z-20 flex w-[64px] shrink-0 flex-col items-center overflow-y-auto border-r border-[#E4E4E7] bg-white px-1 py-2.5">
      {/* Core Pointer & Creative Items */}
      <div className="flex w-full flex-col gap-0.5">
        <ToolButton
          icon={<MousePointer2 className="h-4 w-4 stroke-[1.6]" />}
          label="Select"
          active={toolMode === "select"}
          onClick={() => onSetToolMode("select")}
        />
        <ToolButton
          icon={<StickyNote className="h-4 w-4 stroke-[1.6]" />}
          label="Note"
          draggableType="note"
          onClick={() => onAddBlock("note")}
        />
        <ToolButton
          icon={<Link2 className="h-4 w-4 stroke-[1.6]" />}
          label="Link"
          onClick={() => onOpenImport("url")}
        />
        <ToolButton
          icon={<CheckSquare className="h-4 w-4 stroke-[1.6]" />}
          label="To-do"
          draggableType="todo"
          onClick={() => onAddBlock("todo")}
        />
        <ToolButton
          icon={<Spline className="h-4 w-4 stroke-[1.6]" />}
          label="Line"
          active={toolMode === "connect"}
          onClick={() => onSetToolMode(toolMode === "connect" ? "select" : "connect")}
        />
        <ToolButton
          icon={<FolderPlus className="h-4 w-4 stroke-[1.6]" />}
          label="Board"
          draggableType="subboard"
          onClick={() => onAddBlock("subboard")}
        />
        <ToolButton
          icon={<Columns3 className="h-4 w-4 stroke-[1.6]" />}
          label="Column"
          draggableType="column"
          onClick={() => onAddBlock("column")}
        />
        <ToolButton
          icon={<MessageSquare className="h-4 w-4 stroke-[1.6]" />}
          label="Comment"
          draggableType="comment"
          onClick={() => onAddBlock("comment")}
        />
        <ToolButton
          icon={<Table2 className="h-4 w-4 stroke-[1.6]" />}
          label="Table"
          draggableType="table"
          onClick={() => onAddBlock("table")}
        />
      </div>

      <div className="my-2 h-px w-8 bg-[#E4E4E7]" />

      {/* Brand Master Smart Blocks */}
      <div className="flex w-full flex-col gap-0.5">
        <ToolButton
          icon={<ImageIcon className="h-4 w-4 stroke-[1.6]" />}
          label="Photo"
          draggableType="image"
          onClick={() => onAddBlock("image")}
        />
        <ToolButton
          icon={<Palette className="h-4 w-4 stroke-[1.6]" />}
          label="Swatch"
          draggableType="swatch"
          onClick={() => onAddBlock("swatch")}
        />
        <ToolButton
          icon={<Type className="h-4 w-4 stroke-[1.6]" />}
          label="Type"
          draggableType="typography"
          onClick={() => onAddBlock("typography")}
        />
        <ToolButton
          icon={<ShieldCheck className="h-4 w-4 stroke-[1.6]" />}
          label="Logo"
          draggableType="logo_tester"
          onClick={() => onAddBlock("logo_tester")}
        />
        <ToolButton
          icon={<Camera className="h-4 w-4 stroke-[1.6]" />}
          label="Brief"
          draggableType="brief"
          onClick={() => onAddBlock("brief")}
        />
        <ToolButton
          icon={<Presentation className="h-4 w-4 stroke-[1.6]" />}
          label="Frame"
          draggableType="frame"
          onClick={() => onAddBlock("frame")}
        />
      </div>

      <div className="my-2 h-px w-8 bg-[#E4E4E7]" />

      {/* Media & Utility */}
      <div className="mt-auto flex w-full flex-col gap-0.5">
        <ToolButton
          icon={<ImagePlus className="h-4 w-4 stroke-[1.6]" />}
          label="Import"
          onClick={() => onOpenImport("upload")}
        />
        <ToolButton
          icon={<FolderOpen className="h-4 w-4 stroke-[1.6]" />}
          label="Assets"
          onClick={onOpenAssets}
        />
        <ToolButton
          icon={<Paperclip className="h-4 w-4 stroke-[1.6]" />}
          label="File"
          onClick={onOpenUploadFile}
        />
        <ToolButton
          icon={<PenTool className="h-4 w-4 stroke-[1.6]" />}
          label="Draw"
          active={toolMode === "draw"}
          onClick={() => onSetToolMode(toolMode === "draw" ? "select" : "draw")}
        />
        <ToolButton
          icon={<Trash2 className="h-4 w-4 stroke-[1.6]" />}
          label="Trash"
          badge={trashCount}
          onClick={onOpenTrash}
        />
      </div>
    </aside>
  );
}
