"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ResultSections } from "@/components/analyze/ResultSections";
import { useAppStore } from "@/lib/store/useAppStore";
import { useHydrated } from "@/lib/store/useAppStore";

export default function SavedAnalysisPage() {
  const params = useParams<{ id: string }>();
  const hydrated = useHydrated();
  const analyses = useAppStore((s) => s.analyses);
  const record = analyses.find((a) => a.id === params?.id);

  if (!hydrated) return <div className="p-6 text-sm text-slate-500">저장한 분석을 불러오는 중입니다.</div>;
  if (!record) {
    return (
      <div className="p-6">
        <p className="text-sm text-slate-600">저장한 분석을 찾을 수 없습니다. 이 브라우저에 저장된 기록만 볼 수 있습니다.</p>
        <Link href="/app/analyze" className="btn btn-secondary btn-sm mt-3">
          분석 화면으로
        </Link>
      </div>
    );
  }

  return (
    <div className="px-4 py-4 lg:px-0">
      <div className="mb-3 flex items-center gap-2">
        <Link href="/app/analyze" className="btn btn-ghost btn-sm">
          ← 분석
        </Link>
        <h1 className="text-base font-bold text-navy-900">{record.title}</h1>
        <span className="text-[11px] text-slate-400">{record.createdAt.slice(0, 10)}</span>
      </div>
      <ResultSections result={record.result} extracted={record.extracted} onSave={() => undefined} saved />
      <details className="mt-3 card p-3">
        <summary className="cursor-pointer text-[12px] font-semibold text-slate-600">붙여넣은 원문 보기</summary>
        <pre className="mt-2 whitespace-pre-wrap text-[11px] leading-relaxed text-slate-600">{record.rawText}</pre>
      </details>
    </div>
  );
}
