"use client";

import Link from "next/link";
import { useAppStore } from "@/lib/store/useAppStore";
import { PERSONAS } from "@/lib/demo/personas";

export function AppHeader() {
  const personaId = useAppStore((s) => s.personaId);
  const notifications = useAppStore((s) => s.notifications);
  const unread = notifications.filter((n) => !n.read).length;
  const persona = PERSONAS.find((p) => p.id === personaId);

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link href="/app" className="flex items-baseline gap-2">
          <span className="text-lg font-extrabold tracking-tight text-navy-800">집중</span>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">JibJung</span>
        </Link>
        <div className="flex items-center gap-2">
          <span className="badge badge-neutral hidden sm:inline-flex">
            {persona ? `${persona.label}으로 체험 중` : "내 조건으로 체험 중"}
          </span>
          <span className="badge badge-info sm:hidden">데모</span>
          <Link
            href="/app/notifications"
            className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            aria-label={`알림 센터${unread > 0 ? `, 읽지 않은 알림 ${unread}건` : ""}`}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M6 9a6 6 0 1 1 12 0c0 4 1.5 5.5 2 6H4c.5-.5 2-2 2-6Z" strokeLinejoin="round" />
              <path d="M10 20a2 2 0 0 0 4 0" strokeLinecap="round" />
            </svg>
            {unread > 0 ? (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
                {unread}
              </span>
            ) : null}
          </Link>
        </div>
      </div>
    </header>
  );
}
