"use client";

import { useState } from "react";

export function Disclaimer({ text, compact = false }: { text: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  if (compact) {
    return (
      <div className="rounded-xl border border-line bg-white px-3 py-2 text-[11px] leading-relaxed text-slate-500">
        <details>
          <summary className="cursor-pointer font-semibold text-slate-600">참고 정보 안내와 출처 보기</summary>
          <p className="mt-2">{text}</p>
        </details>
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-line bg-white px-3 py-2 text-[11px] leading-relaxed text-slate-500">
      <p className={open ? "" : "line-clamp-2"}>{text}</p>
      <button type="button" className="btn-ghost text-[11px] underline" onClick={() => setOpen((v) => !v)}>
        {open ? "접기" : "전문 보기"}
      </button>
    </div>
  );
}
