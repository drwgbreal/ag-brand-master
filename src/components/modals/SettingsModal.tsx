"use client";

import { useEffect, useState } from "react";
import { Copy, KeyRound, Plus, Trash2, X } from "lucide-react";

interface ApiTokenRow {
  id: string;
  name: string;
  last_used_at: string | null;
  created_at: string;
}

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  onNotify: (msg: string, tone?: "info" | "error") => void;
}

export default function SettingsModal({ open, onClose, onNotify }: SettingsModalProps) {
  const [tokens, setTokens] = useState<ApiTokenRow[]>([]);
  const [name, setName] = useState("");
  const [newRawToken, setNewRawToken] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    fetch("/api/tokens")
      .then((r) => r.json())
      .then((d) => setTokens(d.tokens || []))
      .catch(() => {});
  }, [open]);

  if (!open) return null;

  async function createToken() {
    if (!name.trim()) return;
    const res = await fetch("/api/tokens", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim() }),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.error || "Could not create API token.", "error");
      return;
    }
    setNewRawToken(data.token);
    setTokens((prev) => [data.record, ...prev]);
    setName("");
  }

  async function deleteToken(id: string) {
    const res = await fetch(`/api/tokens?id=${id}`, { method: "DELETE" });
    if (res.ok) setTokens((prev) => prev.filter((t) => t.id !== id));
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[#E4E4E7] bg-white p-6 shadow-floating"
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl text-[#18181B]">Settings &amp; API Tokens</h2>
            <p className="text-xs text-[#71717A]">
              Generate Bearer tokens for MCP / headless <code className="font-mono">/api/v1/*</code> access.
            </p>
          </div>
          <button onClick={onClose} className="rounded p-1 text-[#71717A] hover:bg-[#F4F4F5]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Token label (e.g. MCP Agent)"
              className="flex-1 rounded-lg border border-[#E4E4E7] px-3 py-1.5 text-xs outline-none focus:border-[#18181B]"
            />
            <button
              onClick={createToken}
              className="inline-flex items-center gap-1 rounded-lg bg-[#18181B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#27272A]"
            >
              <Plus className="h-3.5 w-3.5" /> Create
            </button>
          </div>

          {newRawToken && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs">
              <div className="mb-1 font-semibold text-emerald-900">
                Copy now — shown once only
              </div>
              <div className="flex items-center gap-2">
                <code className="flex-1 truncate rounded bg-white px-2 py-1 font-mono text-[11px] text-[#18181B]">
                  {newRawToken}
                </code>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(newRawToken).catch(() => {});
                    onNotify("Copied API token.");
                  }}
                  className="rounded border border-emerald-300 bg-white p-1.5 text-emerald-900"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          <div className="max-h-48 space-y-1.5 overflow-y-auto">
            {tokens.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#A1A1AA]">No active API tokens.</p>
            ) : (
              tokens.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-3.5 w-3.5 text-[#71717A]" />
                    <span className="font-medium text-[#18181B]">{t.name}</span>
                  </div>
                  <button
                    onClick={() => deleteToken(t.id)}
                    className="text-[#A1A1AA] hover:text-red-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
