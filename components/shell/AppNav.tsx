"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/app", label: "홈", icon: "home" },
  { href: "/app/explore", label: "탐색", icon: "map" },
  { href: "/app/programs", label: "지원", icon: "shield" },
  { href: "/app/analyze", label: "분석", icon: "search" },
  { href: "/app/me", label: "내 정보", icon: "user" },
] as const;

function Icon({ name }: { name: string }) {
  const common = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (name) {
    case "home":
      return (
        <svg {...common} aria-hidden>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V21h14V9.5" />
        </svg>
      );
    case "map":
      return (
        <svg {...common} aria-hidden>
          <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z" />
          <path d="M9 4v14M15 6v14" />
        </svg>
      );
    case "shield":
      return (
        <svg {...common} aria-hidden>
          <path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case "search":
      return (
        <svg {...common} aria-hidden>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      );
    default:
      return (
        <svg {...common} aria-hidden>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M5 21c0-3.5 3-6 7-6s7 2.5 7 6" />
        </svg>
      );
  }
}

function isActive(pathname: string, href: string): boolean {
  if (href === "/app") return pathname === "/app";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="주요 화면"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 backdrop-blur lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex max-w-lg">
        {TABS.map((tab) => {
          const active = isActive(pathname, tab.href);
          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-col items-center gap-1 py-2.5 text-[11px] ${
                  active ? "font-bold text-navy-900" : "text-slate-500"
                }`}
              >
                <span
                  className={`absolute top-0 h-0.5 w-8 rounded-full ${active ? "bg-amber-500" : "bg-transparent"}`}
                  aria-hidden
                />
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-full transition ${
                    active ? "bg-amber-100 text-amber-700" : ""
                  }`}
                >
                  <Icon name={tab.icon} />
                </span>
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SideNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="주요 화면" className="sticky top-16 hidden w-52 shrink-0 lg:block">
      <ul className="space-y-1 py-4">
        {TABS.map((tab) => {
          const active = isActive(pathname, tab.href);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-sm transition ${
                  active ? "bg-white font-bold text-navy-900 shadow-sm ring-1 ring-amber-100" : "text-slate-600 hover:bg-white/70"
                }`}
              >
                <span
                  className={`absolute left-0 h-5 w-1 rounded-full ${
                    active ? "bg-gradient-to-b from-amber-400 to-mint-400" : "bg-transparent"
                  }`}
                  aria-hidden
                />
                <span className={active ? "text-amber-600" : ""}>
                  <Icon name={tab.icon} />
                </span>
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="mt-2 rounded-xl border border-line bg-white p-3 text-[11px] leading-relaxed text-slate-500">
        판정은 규칙 엔진이 하고 AI는 설명만 합니다. 모든 매물은 데모 샘플입니다.
      </div>
    </nav>
  );
}
