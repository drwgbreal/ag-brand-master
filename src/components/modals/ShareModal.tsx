"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Globe, Lock, Trash2, UserPlus, X } from "lucide-react";
import type { Board, BoardMember, BoardRole, ShareMode, SharePermission } from "@/types/ag";

interface ShareModalProps {
  open: boolean;
  board: Board;
  members: BoardMember[];
  onClose: () => void;
  onUpdateBoard: (patch: Record<string, unknown>) => Promise<boolean>;
  onMembersChange: (members: BoardMember[]) => void;
  onNotify: (msg: string, tone?: "info" | "error") => void;
}

export default function ShareModal({
  open,
  board,
  members,
  onClose,
  onUpdateBoard,
  onMembersChange,
  onNotify,
}: ShareModalProps) {
  const [slug, setSlug] = useState(board.slug);
  const [isPublic, setIsPublic] = useState(board.is_public);
  const [shareMode, setShareMode] = useState<ShareMode>(board.share_mode);
  const [sharePermission, setSharePermission] = useState<SharePermission>(
    board.share_permission
  );
  const [passcode, setPasscode] = useState("");
  const [expiresAt, setExpiresAt] = useState(
    board.share_expires_at ? board.share_expires_at.slice(0, 10) : ""
  );
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Exclude<BoardRole, "owner">>("editor");

  useEffect(() => {
    if (!open) return;
    setSlug(board.slug);
    setIsPublic(board.is_public);
    setShareMode(board.share_mode);
    setSharePermission(board.share_permission);
    setExpiresAt(board.share_expires_at ? board.share_expires_at.slice(0, 10) : "");
    setPasscode("");
  }, [open, board]);

  if (!open) return null;

  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const shareUrl = `${origin}/b/${slug}`;

  async function saveShareSettings() {
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        slug,
        is_public: isPublic,
        share_mode: shareMode,
        share_permission: sharePermission,
        share_expires_at: expiresAt ? new Date(`${expiresAt}T23:59:59Z`).toISOString() : null,
      };
      if (passcode.trim()) {
        payload.share_passcode = passcode.trim();
      }
      const ok = await onUpdateBoard(payload);
      if (ok) {
        setPasscode("");
        onNotify("Share settings saved.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function clearPasscode() {
    const ok = await onUpdateBoard({ share_passcode: null });
    if (ok) onNotify("Passcode removed.");
  }

  async function inviteCollaborator() {
    if (!inviteEmail.trim()) return;
    const res = await fetch(`/api/boards/${board.id}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole }),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.error || "Could not invite collaborator.", "error");
      return;
    }
    const next = [...members.filter((m) => m.user_id !== data.member.user_id), data.member];
    onMembersChange(next);
    setInviteEmail("");
    onNotify("Collaborator added.");
  }

  async function removeMember(userId: string) {
    const res = await fetch(`/api/boards/${board.id}/members?userId=${userId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      onMembersChange(members.filter((m) => m.user_id !== userId));
    }
  }

  function copyLink() {
    navigator.clipboard.writeText(shareUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-[#E4E4E7] bg-white p-6 shadow-floating"
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl text-[#18181B]">Share &amp; Privacy</h2>
            <p className="text-xs text-[#71717A]">
              Boards are private by default. Choose what clients can see.
            </p>
          </div>
          <button onClick={onClose} className="rounded p-1 text-[#71717A] hover:bg-[#F4F4F5]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Public Toggle */}
          <div className="flex items-center justify-between rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3">
            <div className="flex items-center gap-2.5">
              {isPublic ? (
                <Globe className="h-4 w-4 text-emerald-600" />
              ) : (
                <Lock className="h-4 w-4 text-[#71717A]" />
              )}
              <div>
                <div className="text-xs font-semibold text-[#18181B]">
                  {isPublic ? "Custom Share Link Active" : "Private Board"}
                </div>
                <div className="text-[11px] text-[#71717A]">
                  {isPublic
                    ? "Accessible via the clean URL below."
                    : "Only you and invited collaborators can access."}
                </div>
              </div>
            </div>
            <button
              onClick={() => setIsPublic((v) => !v)}
              className={`h-6 w-11 rounded-full p-0.5 transition ${
                isPublic ? "bg-[#18181B]" : "bg-[#D4D4D8]"
              }`}
            >
              <div
                className={`h-5 w-5 rounded-full bg-white shadow transition ${
                  isPublic ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* Custom Slug */}
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#52525B]">
              Custom Shareable URL (no exclamation marks)
            </label>
            <div className="flex items-center gap-2">
              <div className="flex flex-1 items-center rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-2.5 py-1.5 font-mono text-xs">
                <span className="text-[#A1A1AA]">/b/</span>
                <input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                  className="w-full bg-transparent text-[#18181B] outline-none"
                />
              </div>
              <button
                onClick={copyLink}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E7] px-3 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#F4F4F5]"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>

          {/* Visibility Mode & Permission */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#52525B]">
                Selective Visibility
              </label>
              <select
                value={shareMode}
                onChange={(e) => setShareMode(e.target.value as ShareMode)}
                className="w-full rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#18181B]"
              >
                <option value="full">Entire Board</option>
                <option value="frames_only">Published Frames Only</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#52525B]">
                Link Permission
              </label>
              <select
                value={sharePermission}
                onChange={(e) => setSharePermission(e.target.value as SharePermission)}
                className="w-full rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#18181B]"
              >
                <option value="view">View only</option>
                <option value="comment">Can comment</option>
                <option value="edit">Can edit</option>
              </select>
            </div>
          </div>

          {/* Passcode & Expiration */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-[11px] font-medium text-[#52525B]">
                  Passcode (optional)
                </label>
                {board.has_passcode && (
                  <button
                    onClick={clearPasscode}
                    className="text-[10px] text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder={board.has_passcode ? "Set — type to replace" : "Leave blank for none"}
                className="w-full rounded-lg border border-[#E4E4E7] px-2.5 py-1.5 text-xs outline-none focus:border-[#18181B]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#52525B]">
                Expiration Date (optional)
              </label>
              <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full rounded-lg border border-[#E4E4E7] px-2.5 py-1.5 text-xs outline-none focus:border-[#18181B]"
              />
            </div>
          </div>

          <button
            onClick={saveShareSettings}
            disabled={saving}
            className="w-full rounded-lg bg-[#18181B] py-2 text-xs font-medium text-white hover:bg-[#27272A] disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Share Settings"}
          </button>

          {/* Collaborators */}
          <div className="border-t border-[#F4F4F5] pt-4">
            <h3 className="mb-2 text-xs font-semibold text-[#18181B]">Collaborators</h3>
            <div className="flex gap-2">
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="collaborator@studio.com"
                className="flex-1 rounded-lg border border-[#E4E4E7] px-2.5 py-1.5 text-xs outline-none focus:border-[#18181B]"
              />
              <select
                value={inviteRole}
                onChange={(e) =>
                  setInviteRole(e.target.value as Exclude<BoardRole, "owner">)
                }
                className="rounded-lg border border-[#E4E4E7] px-2 py-1.5 text-xs"
              >
                <option value="editor">Editor</option>
                <option value="commenter">Commenter</option>
                <option value="viewer">Viewer</option>
              </select>
              <button
                onClick={inviteCollaborator}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E7] px-2.5 py-1.5 text-xs font-medium hover:bg-[#F4F4F5]"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Invite
              </button>
            </div>

            <div className="mt-3 max-h-28 space-y-1.5 overflow-y-auto">
              {members.map((m) => (
                <div
                  key={m.user_id}
                  className="flex items-center justify-between rounded-lg bg-[#FAFAFA] px-2.5 py-1.5 text-xs"
                >
                  <span className="truncate text-[#27272A]">
                    {m.profiles?.email || m.user_id}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase text-[#71717A]">{m.role}</span>
                    {m.role !== "owner" && (
                      <button
                        onClick={() => removeMember(m.user_id)}
                        className="text-[#A1A1AA] hover:text-red-500"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
