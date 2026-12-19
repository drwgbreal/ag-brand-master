"use client";

import { Plus } from "lucide-react";
import type { Block, TableBlockContent } from "@/types/ag";

interface TableBlockProps {
  block: Block;
  readOnly: boolean;
  onUpdateContent: (patch: Partial<TableBlockContent>) => void;
}

export default function TableBlock({ block, readOnly, onUpdateContent }: TableBlockProps) {
  const c = block.content_json as unknown as TableBlockContent;
  const headers = c.headers || ["Column 1", "Column 2", "Column 3"];
  const rows = c.rows || [["", "", ""]];

  function updateCell(rIdx: number, cIdx: number, value: string) {
    const next = rows.map((row, ri) =>
      ri === rIdx ? row.map((cell, ci) => (ci === cIdx ? value : cell)) : row
    );
    onUpdateContent({ rows: next });
  }

  function addRow() {
    onUpdateContent({ rows: [...rows, headers.map(() => "")] });
  }

  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-lg border border-[#E4E4E7] bg-white p-3 shadow-card">
      <div className="mb-2 flex items-center justify-between">
        <input
          readOnly={readOnly}
          value={c.title || "Table"}
          onChange={(e) => onUpdateContent({ title: e.target.value })}
          onPointerDown={(e) => !readOnly && e.stopPropagation()}
          className="bg-transparent text-xs font-semibold text-[#18181B] outline-none"
        />
        {!readOnly && (
          <button
            onPointerDown={(e) => e.stopPropagation()}
            onClick={addRow}
            className="inline-flex items-center gap-1 rounded border border-[#E4E4E7] px-1.5 py-0.5 text-[10px] text-[#52525B] hover:bg-[#F4F4F5]"
          >
            <Plus className="h-3 w-3" /> Row
          </button>
        )}
      </div>

      <div
        onPointerDown={(e) => !readOnly && e.stopPropagation()}
        className="flex-1 overflow-auto"
      >
        <table className="w-full border-collapse text-left text-[11px]">
          <thead>
            <tr>
              {headers.map((h, idx) => (
                <th
                  key={idx}
                  className="border-b border-[#E4E4E7] bg-[#FAFAFA] px-2 py-1.5 font-semibold text-[#52525B]"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rIdx) => (
              <tr key={rIdx} className="border-b border-[#F4F4F5]">
                {headers.map((_, cIdx) => (
                  <td key={cIdx} className="px-1.5 py-1">
                    <input
                      readOnly={readOnly}
                      value={row[cIdx] || ""}
                      onChange={(e) => updateCell(rIdx, cIdx, e.target.value)}
                      className="w-full bg-transparent text-[#27272A] outline-none"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
