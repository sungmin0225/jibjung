import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/common/Logo";

export const metadata: Metadata = {
  title: "페이지를 찾을 수 없어요 | 집중 (Zip-ing)",
};

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-14 max-w-3xl items-center px-4">
          <Logo href="/" size="sm" />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 items-center px-4 py-10">
        <section className="card card-pad w-full text-center sm:p-8">
          <p className="text-[12px] font-bold tracking-[0.18em] text-amber-700">404</p>
          <h1 className="mt-2 text-xl font-extrabold text-navy-900 sm:text-2xl">찾으려는 페이지가 없어요</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-slate-600">
            주소가 바뀌었거나 주소를 잘못 입력했을 수 있어요. 홈으로 돌아가거나 바로 체험을 시작해 보세요.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link href="/" className="btn btn-primary">
              홈으로
            </Link>
            <Link href="/#start" className="btn btn-accent">
              30초 체험 시작
            </Link>
            <Link href="/onboarding" className="btn btn-secondary">
              내 조건으로 시작
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
