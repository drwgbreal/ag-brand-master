"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bell,
  ChevronRight,
  Download,
  Eye,
  Grid,
  Lock,
  Play,
  Redo2,
  Search,
  Settings,
  Share2,
  Undo2,
  Unlock,
} from "lucide-react";
import type { BoardSettings, BreadcrumbItem, CollaboratorPresence } from "@/types/ag";
import { cn } from "@/lib/utils";
import ThemeToggle from "@/components/ui/ThemeToggle";

interface TopHeaderBarProps {
  title: string;
  breadcrumbs: BreadcrumbItem[];
  settings: BoardSettings;
  collaborators: CollaboratorPresence[];
  canUndo: boolean;
  canRedo: boolean;
  savingState: "idle" | "saving" | "saved";
  readOnly: boolean;
  onRenameTitle: (next: string) => void;
  onUpdateSettings: (patch: Partial<BoardSettings>) => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenShare: () => void;
  onOpenPresent: () => void;
  onOpenExport: () => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
}

export default function TopHeaderBar({
  title,
  breadcrumbs,
  settings,
  collaborators,
  canUndo,
  canRedo,
  savingState,
  readOnly,
  onRenameTitle,
  onUpdateSettings,
  onUndo,
  onRedo,
  onOpenShare,
  onOpenPresent,
  onOpenExport,
  onOpenSearch,
  onOpenSettings,
}: TopHeaderBarProps) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [draft, setDraft] = useState(title);
  const [viewOpen, setViewOpen] = useState(false);

  function commitTitle() {
    setEditingTitle(false);
    const trimmed = draft.trim();
    if (trimmed && trimmed !== title) {
      onRenameTitle(trimmed);
    } else {
      setDraft(title);
    }
  }

  return (
    <header className="relative z-30 flex h-13 min-h-[52px] items-center justify-between gap-3 border-b border-[#E4E4E7] bg-white px-4">
      {/* Left: Brand Wordmark & Nested Breadcrumbs */}
      <div className="flex min-w-0 items-center gap-2">
        <Link
          href="/"
          className="shrink-0 font-serif text-xl tracking-tight text-[#18181B] hover:opacity-80"
        >
          AG!
        </Link>
        <div className="hidden min-w-0 items-center gap-1 text-xs text-[#71717A] md:flex">
          {breadcrumbs.map((crumb) => (
            <div key={crumb.id} className="flex min-w-0 items-center gap-1">
              <ChevronRight className="h-3 w-3 shrink-0 text-[#D4D4D8]" />
              <Link
                href={crumb.href}
                className="max-w-[140px] truncate hover:text-[#18181B]"
              >
                {crumb.title}
              </Link>
            </div>
          ))}
        </div>
        {!readOnly && (
          <div className="ml-2 hidden items-center gap-0.5 lg:flex">
            <button
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo (Cmd/Ctrl+Z)"
              className="rounded p-1 text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#18181B] disabled:opacity-30"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={onRedo}
              disabled={!canRedo}
              title="Redo (Cmd/Ctrl+Shift+Z)"
              className="rounded p-1 text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#18181B] disabled:opacity-30"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Center: Inline-editable editorial serif board title */}
      <div className="flex min-w-0 flex-1 items-center justify-center">
        {editingTitle && !readOnly ? (
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitTitle();
              if (e.key === "Escape") {
                setDraft(title);
                setEditingTitle(false);
              }
            }}
            className="w-full max-w-xs rounded border border-[#18181B] bg-[#FAFAFA] px-2 py-0.5 text-center font-serif text-xl text-[#18181B] outline-none"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              if (readOnly) return;
              setDraft(title);
              setEditingTitle(true);
            }}
            className="max-w-sm truncate font-serif text-xl tracking-tight text-[#18181B] hover:opacity-75"
            title={readOnly ? title : "Click to rename board"}
          >
            {title}
          </button>
        )}
        {!readOnly && savingState === "saving" && (
          <span className="ml-2 hidden text-[10px] text-[#A1A1AA] sm:inline">Saving…</span>
        )}
      </div>

      {/* Right: Presence, Actions, View, Search, Notifications, Settings */}
      <div className="flex shrink-0 items-center gap-1.5">
        {collaborators.length > 0 && (
          <div className="mr-1 hidden -space-x-1.5 sm:flex">
            {collaborators.slice(0, 4).map((c) => (
              <div
                key={c.userId}
                title={c.name}
                style={{ backgroundColor: c.color }}
                className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-[10px] font-semibold text-white"
              >
                {c.name.slice(0, 1).toUpperCase()}
              </div>
            ))}
          </div>
        )}

        {!readOnly && (
          <button
            onClick={onOpenShare}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1.5 text-xs font-medium text-[#18181B] transition hover:bg-[#F4F4F5]"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Share</span>
          </button>
        )}

        <button
          onClick={onOpenPresent}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#18181B] px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#27272A]"
        >
          <Play className="h-3 w-3 fill-current" />
          <span className="hidden sm:inline">Present</span>
        </button>

        <button
          onClick={onOpenExport}
          title="Export PNG, PDF Deck, or Design Tokens"
          className="rounded-lg border border-[#E4E4E7] bg-white p-1.5 text-[#52525B] transition hover:bg-[#F4F4F5] hover:text-[#18181B]"
        >
          <Download className="h-3.5 w-3.5" />
        </button>

        <div className="relative">
          <button
            onClick={() => setViewOpen((v) => !v)}
            title="View options"
            className={cn(
              "rounded-lg border border-[#E4E4E7] bg-white p-1.5 text-[#52525B] transition hover:bg-[#F4F4F5] hover:text-[#18181B]",
              viewOpen && "bg-[#F4F4F5] text-[#18181B]"
            )}
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          {viewOpen && (
            <div
              onMouseLeave={() => setViewOpen(false)}
              className="absolute right-0 top-full mt-1.5 w-48 rounded-xl border border-[#E4E4E7] bg-white p-1.5 text-xs shadow-floating"
            >
              <button
                onClick={() => onUpdateSettings({ dotGrid: !settings.dotGrid })}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 hover:bg-[#F4F4F5]"
              >
                <span className="flex items-center gap-2">
                  <Grid className="h-3.5 w-3.5 text-[#71717A]" /> Dot grid
                </span>
                <span className="text-[10px] text-[#71717A]">
                  {settings.dotGrid ? "On" : "Off"}
                </span>
              </button>
              <button
                onClick={() => onUpdateSettings({ snapToGrid: !settings.snapToGrid })}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 hover:bg-[#F4F4F5]"
              >
                <span>Snap to grid (20px)</span>
                <span className="text-[10px] text-[#71717A]">
                  {settings.snapToGrid ? "On" : "Off"}
                </span>
              </button>
              <button
                onClick={() => onUpdateSettings({ lockLayout: !settings.lockLayout })}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 hover:bg-[#F4F4F5]"
              >
                <span className="flex items-center gap-2">
                  {settings.lockLayout ? (
                    <Lock className="h-3.5 w-3.5 text-[#18181B]" />
                  ) : (
                    <Unlock className="h-3.5 w-3.5 text-[#71717A]" />
                  )}
                  Lock layout
                </span>
                <span className="text-[10px] text-[#71717A]">
                  {settings.lockLayout ? "On" : "Off"}
                </span>
              </button>
              <button
                onClick={() =>
                  onUpdateSettings({ hidePrivateFrames: !settings.hidePrivateFrames })
                }
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 hover:bg-[#F4F4F5]"
              >
                <span>Hide private frames</span>
                <span className="text-[10px] text-[#71717A]">
                  {settings.hidePrivateFrames ? "On" : "Off"}
                </span>
              </button>
            </div>
          )}
        </div>

        <ThemeToggle className="h-[30px] w-[30px]" />

        <button
          onClick={onOpenSearch}
          title="Search board (Cmd/Ctrl+K)"
          className="rounded-lg border border-[#E4E4E7] bg-white p-1.5 text-[#52525B] transition hover:bg-[#F4F4F5] hover:text-[#18181B]"
        >
          <Search className="h-3.5 w-3.5" />
        </button>

        {!readOnly && (
          <>
            <button
              title="Notifications"
              className="hidden rounded-lg border border-[#E4E4E7] bg-white p-1.5 text-[#52525B] transition hover:bg-[#F4F4F5] hover:text-[#18181B] sm:inline-flex"
            >
              <Bell className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={onOpenSettings}
              title="Board settings & API tokens"
              className="rounded-lg border border-[#E4E4E7] bg-white p-1.5 text-[#52525B] transition hover:bg-[#F4F4F5] hover:text-[#18181B]"
            >
              <Settings className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>
    </header>
  );
}
