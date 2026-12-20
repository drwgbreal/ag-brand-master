"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  FolderKanban,
  FolderOpen,
  Globe,
  Grid3x3,
  Layers,
  LayoutTemplate,
  Lock,
  LogOut,
  Palette,
  Plus,
  Presentation,
  Search,
  Sparkles,
  Trash2,
  Loader2,
} from "lucide-react";
import type { Board, TemplateDefinition } from "@/types/ag";
import { createClient } from "@/lib/supabase/client";
import { TEMPLATES } from "@/lib/templates";
import { timeAgo } from "@/lib/utils";
import ThemeToggle from "@/components/ui/ThemeToggle";
import AssetLibraryModal from "@/components/modals/AssetLibraryModal";

interface DashboardClientProps {
  workspaceName: string;
  userEmail: string;
  initialBoards: Board[];
}

function TemplatePreview({ template }: { template: TemplateDefinition }) {
  const iconMap: Record<string, React.ReactNode> = {
    "brand-mood-board": <Palette className="h-4 w-4 text-[#52525B]" />,
    "brand-dna": <Sparkles className="h-4 w-4 text-[#52525B]" />,
    "brand-guidelines": <Layers className="h-4 w-4 text-[#52525B]" />,
    "campaign-concept": <FolderKanban className="h-4 w-4 text-[#52525B]" />,
    "shot-list": <Camera className="h-4 w-4 text-[#52525B]" />,
    "competitor-audit": <Search className="h-4 w-4 text-[#52525B]" />,
    "social-grid": <Grid3x3 className="h-4 w-4 text-[#52525B]" />,
    "client-pitch": <Presentation className="h-4 w-4 text-[#52525B]" />,
  };

  if (template.id === "brand-mood-board") {
    return (
      <div className="relative h-28 w-full overflow-hidden rounded-lg border border-[#E4E4E7] bg-[#F4F4F5] p-3">
        <div className="absolute left-3 top-3 h-14 w-10 rounded bg-[#E4E4E7]" />
        <div className="absolute left-15 top-4 h-9 w-12 rounded bg-[#D4D4D8]" style={{ left: 58 }} />
        <div className="absolute left-[114px] top-3 h-12 w-10 rounded bg-[#E4E4E7]" />
        <div className="absolute bottom-3 left-5 h-8 w-12 rounded bg-[#D4D4D8]" />
        <div className="absolute bottom-3 left-[74px] h-10 w-10 rounded bg-[#E4E4E7]" />
        <div className="absolute left-[42px] top-11 h-6 w-14 rounded border border-[#E4E4E7] bg-white shadow-sm" />
        <div className="absolute right-3 top-3 flex flex-col gap-1.5">
          <div className="h-6 w-6 rounded-sm border border-[#E4E4E7] bg-white">
            <div className="h-4 w-full bg-[#CCCED2]" />
          </div>
          <div className="h-6 w-6 rounded-sm border border-[#E4E4E7] bg-white">
            <div className="h-4 w-full bg-[#A1A1AA]" />
          </div>
          <div className="h-6 w-6 rounded-sm border border-[#E4E4E7] bg-white">
            <div className="h-4 w-full bg-[#18181B]" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-28 w-full items-center justify-center rounded-lg border border-[#E4E4E7] bg-[#F4F4F5]">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E4E4E7] bg-white shadow-sm">
        {iconMap[template.id] || <LayoutTemplate className="h-4 w-4 text-[#52525B]" />}
      </div>
    </div>
  );
}

export default function DashboardClient({
  workspaceName,
  userEmail,
  initialBoards,
}: DashboardClientProps) {
  const router = useRouter();
  const [boards, setBoards] = useState<Board[]>(initialBoards);
  const [creatingId, setCreatingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [assetsOpen, setAssetsOpen] = useState(false);

  const rootBoards = boards.filter(
    (b) =>
      !b.parent_board_id &&
      (b.title.toLowerCase().includes(search.toLowerCase()) ||
        b.template_type.toLowerCase().includes(search.toLowerCase()))
  );

  async function createFromTemplate(templateId: string, defaultTitle: string) {
    setError(null);
    setCreatingId(templateId);
    try {
      const res = await fetch("/api/boards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: defaultTitle,
          templateType: templateId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create board.");
        return;
      }
      router.push(`/board/${data.board.id}`);
    } catch {
      setError("Network error while creating board.");
    } finally {
      setCreatingId(null);
    }
  }

  async function deleteBoard(id: string) {
    if (!confirm("Delete this board and all of its blocks permanently?")) return;
    const res = await fetch(`/api/boards/${id}`, { method: "DELETE" });
    if (res.ok) {
      setBoards((prev) => prev.filter((b) => b.id !== id));
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#F4F4F5]">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#E4E4E7] bg-white/90 px-6 backdrop-blur">
        <div className="flex items-center gap-3">
          <span className="font-serif text-2xl tracking-tight text-[#18181B]">AG!</span>
          <span className="h-4 w-px bg-[#E4E4E7]" />
          <span className="text-xs font-medium text-[#71717A]">{workspaceName}</span>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative hidden sm:block">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A1A1AA]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter boards..."
              className="w-52 rounded-lg border border-[#E4E4E7] bg-[#F4F4F5] py-1.5 pl-8 pr-3 text-xs text-[#18181B] outline-none transition focus:border-[#18181B] focus:bg-white"
            />
          </div>

          <button
            onClick={() => setAssetsOpen(true)}
            title="Uploaded Files"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1.5 text-xs font-medium text-[#52525B] transition hover:bg-[#F4F4F5] hover:text-[#18181B]"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Files</span>
          </button>

          <button
            onClick={() => createFromTemplate("brand-mood-board", "Untitled Brand Mood Board")}
            disabled={creatingId !== null}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#18181B] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#27272A] disabled:opacity-60"
          >
            {creatingId === "brand-mood-board" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            New Mood Board
          </button>

          <span className="hidden text-xs text-[#71717A] md:inline">{userEmail}</span>
          <ThemeToggle />
          <button
            onClick={handleSignOut}
            title="Sign out"
            className="rounded-lg border border-[#E4E4E7] bg-white p-1.5 text-[#52525B] transition hover:bg-[#F4F4F5] hover:text-[#18181B]"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-6 py-10">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {/* Recent Boards */}
        <section>
          <div className="mb-4 flex items-end justify-between">
            <div>
              <h1 className="font-serif text-3xl tracking-tight text-[#18181B]">
                Your Boards
              </h1>
              <p className="mt-1 text-xs text-[#71717A]">
                All boards are private by default until shared via custom link.
              </p>
            </div>
            <span className="text-xs text-[#71717A]">{rootBoards.length} boards</span>
          </div>

          {rootBoards.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D4D4D8] bg-white/70 py-14 text-center">
              <Palette className="mb-3 h-7 w-7 text-[#A1A1AA]" />
              <p className="text-sm font-medium text-[#18181B]">No boards yet</p>
              <p className="mt-1 max-w-sm text-xs text-[#71717A]">
                Start from the featured Brand Mood Board below to launch an editorial spatial canvas.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {rootBoards.map((board) => (
                <div
                  key={board.id}
                  className="group relative flex flex-col rounded-xl border border-[#E4E4E7] bg-white p-4 shadow-card transition hover:border-[#D4D4D8] hover:shadow-card-hover"
                >
                  <Link href={`/board/${board.id}`} className="flex-1">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F4F5] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#52525B]">
                        {board.is_public ? (
                          <>
                            <Globe className="h-2.5 w-2.5 text-emerald-600" />
                            Shared
                          </>
                        ) : (
                          <>
                            <Lock className="h-2.5 w-2.5 text-[#71717A]" />
                            Private
                          </>
                        )}
                      </span>
                      <span className="text-[11px] text-[#A1A1AA]">
                        {timeAgo(board.updated_at)}
                      </span>
                    </div>
                    <h3 className="font-serif text-xl text-[#18181B] group-hover:underline group-hover:underline-offset-4">
                      {board.title}
                    </h3>
                    <p className="mt-1 font-mono text-[11px] text-[#A1A1AA]">
                      /b/{board.slug}
                    </p>
                  </Link>
                  <div className="mt-4 flex items-center justify-between border-t border-[#F4F4F5] pt-3">
                    <span className="text-[11px] capitalize text-[#71717A]">
                      {board.template_type.replace(/-/g, " ")}
                    </span>
                    <button
                      onClick={() => deleteBoard(board.id)}
                      className="rounded p-1 text-[#A1A1AA] transition hover:bg-red-50 hover:text-red-600"
                      title="Delete board"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* New Board from Template Gallery */}
        <section>
          <div className="mb-4">
            <h2 className="font-serif text-2xl tracking-tight text-[#18181B]">
              New Board from Template
            </h2>
            <p className="mt-1 text-xs text-[#71717A]">
              Structured smart blocks ready for brand systems, art direction, and client review.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TEMPLATES.map((template) => (
              <button
                key={template.id}
                onClick={() => createFromTemplate(template.id, template.name)}
                disabled={creatingId !== null}
                className="group flex flex-col rounded-xl border border-[#E4E4E7] bg-white p-3.5 text-left shadow-card transition hover:border-[#18181B] hover:shadow-card-hover disabled:opacity-60"
              >
                <TemplatePreview template={template} />
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-[#71717A]">
                    {template.category}
                  </span>
                  {template.featured && (
                    <span className="rounded-full bg-[#18181B] px-2 py-0.5 text-[9px] font-medium uppercase tracking-wider text-white">
                      Featured
                    </span>
                  )}
                </div>
                <h3 className="mt-1 text-sm font-semibold text-[#18181B]">
                  {template.name}
                </h3>
                <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#71717A]">
                  {template.description}
                </p>
                {creatingId === template.id && (
                  <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#18181B]">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Creating board...
                  </div>
                )}
              </button>
            ))}
          </div>
        </section>
      </main>

      <AssetLibraryModal open={assetsOpen} onClose={() => setAssetsOpen(false)} />
    </div>
  );
}
