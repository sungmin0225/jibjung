import Link from "next/link";
import { AppHeader } from "@/components/shell/AppHeader";
import { BottomNav, SideNav } from "@/components/shell/AppNav";
import { DISCLAIMER_TEXT } from "@/lib/constants";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-surface">
      <AppHeader />
      <div className="mx-auto flex w-full max-w-6xl gap-6 px-0 lg:px-4">
        <SideNav />
        <main className="min-w-0 flex-1 pb-24 lg:pb-10">{children}</main>
      </div>
      <footer className="mx-auto max-w-6xl px-4 pb-24 pt-4 text-[11px] leading-relaxed text-slate-500 lg:pb-8">
        <p className="line-clamp-3">{DISCLAIMER_TEXT}</p>
        <div className="mt-1 flex flex-wrap gap-x-3">
          <Link href="/about" className="inline-flex min-h-10 items-center underline">
            데이터 출처와 서비스 소개
          </Link>
          <Link href="/app/me" className="inline-flex min-h-10 items-center underline">
            내 데이터 삭제
          </Link>
        </div>
      </footer>
      <BottomNav />
    </div>
  );
}
