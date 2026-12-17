"use client";

import { useState } from "react";

export type EvidenceItem = { ref: string; quote: string; label?: string };

export function EvidenceToggle({ items, sourceLabel = "근거 보기" }: { items: EvidenceItem[]; sourceLabel?: string }) {
  const [open, setOpen] = useState(false);
  if (items.length === 0) return null;
  return (
    <div className="mt-2">
      <button
        type="button"
        className="btn-ghost text-[12px] underline"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {sourceLabel} ({items.length})
      </button>
      {open ? (
        <ul className="mt-2 space-y-1.5 rounded-xl bg-[#f7f9fc] p-3 text-[12px] leading-relaxed text-slate-600">
          {items.map((item, index) => (
            <li key={`${item.ref}-${index}`}>
              <span className="mr-1 rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500">{item.ref}</span>
              {item.label ? <span className="mr-1 font-semibold text-slate-700">{item.label}:</span> : null}
              <span>{item.quote}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
