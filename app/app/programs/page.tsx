"use client";

import { useMemo, useState } from "react";
import { ProgramCard } from "@/components/program/ProgramCard";
import { ProgramBoard } from "@/components/program/ProgramBoard";
import { FreshnessBadge } from "@/components/common/Badges";
import { Disclaimer } from "@/components/common/Disclaimer";
import { useDerived } from "@/lib/hooks/useDerived";
import { useAppStore } from "@/lib/store/useAppStore";
import { summarizeMatches } from "@/lib/rules/eligibility";
import { DISCLAIMER_TEXT } from "@/lib/constants";
import { CATEGORY_LABELS } from "@/lib/format";
import type { ProgramStatus } from "@/lib/types";

type Tab = "recommend" | "board";
type CategoryFilter = "all" | "loan" | "public_rental" | "subscription" | "subsidy";

export default function ProgramsPage() {
  const { derived, loading } = useDerived();
  const board = useAppStore((s) => s.board);
  const checklists = useAppStore((s) => s.checklists);
  const setProgramStatus = useAppStore((s) => s.setProgramStatus);
  const [tab, setTab] = useState<Tab>("recommend");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [showIneligible, setShowIneligible] = useState(false);

  const view = useMemo(() => {
    if (!derived) return null;
    const visible = derived.matches.filter((m) => (category === "all" ? true : m.program.category === category));
    const recommended = visible.filter((m) => m.verdict !== "ineligible");
    const ineligible = visible.filter((m) => m.verdict === "ineligible");
    return { recommended, ineligible, summary: summarizeMatches(derived.matches) };
  }, [derived, category]);

  if (loading || !derived || !view) {
    return <div className="p-6 text-sm text-slate-500">지원사업 자격을 판정하는 중입니다.</div>;
  }

  return (
    <div className="px-4 py-4 lg:px-0">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h1 className="text-lg font-extrabold text-navy-900">지원사업</h1>
        <FreshnessBadge asOf={derived.data.meta.programsAsOf} label="기준값" />
        <span className="chip">{view.summary}</span>
      </div>

      <div className="flex gap-1 rounded-xl bg-panel-strong p-1">
        <button
          type="button"
          aria-pressed={tab === "recommend"}
          onClick={() => setTab("recommend")}
          className={`flex-1 rounded-lg py-2 text-[13px] font-semibold ${tab === "recommend" ? "bg-white font-bold text-navy-900 shadow-sm ring-1 ring-amber-300" : "text-slate-500"}`}
        >
          추천
        </button>
        <button
          type="button"
          aria-pressed={tab === "board"}
          onClick={() => setTab("board")}
          className={`flex-1 rounded-lg py-2 text-[13px] font-semibold ${tab === "board" ? "bg-white font-bold text-navy-900 shadow-sm ring-1 ring-amber-300" : "text-slate-500"}`}
        >
          내 공고 보드 ({Object.keys(board).length})
        </button>
      </div>

      {tab === "recommend" ? (
        <>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {(["all", "loan", "public_rental", "subscription", "subsidy"] as CategoryFilter[]).map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={category === code}
                onClick={() => setCategory(code)}
                className={`btn btn-sm ${category === code ? "btn-selected" : "btn-secondary"}`}
              >
                {code === "all" ? "전체" : CATEGORY_LABELS[code]}
              </button>
            ))}
          </div>

          <div className="mt-3 space-y-2.5">
            {view.recommended.map((match) => (
              <ProgramCard
                key={match.program.id}
                match={match}
                status={board[match.program.id]?.status}
                onStatus={(status: ProgramStatus) => setProgramStatus(match.program.id, status)}
              />
            ))}
            {view.recommended.length === 0 ? (
              <div className="card card-pad text-center text-[13px] text-slate-600">
                이 유형에서 조건에 맞는 지원사업이 없습니다. 내 정보에서 소득 구간과 자산 구간을 채우면 판정이 더 정확해집니다.
              </div>
            ) : null}
          </div>

          {view.ineligible.length > 0 ? (
            <div className="mt-4">
              <button type="button" className="btn-ghost text-[12px] underline" onClick={() => setShowIneligible((v) => !v)}>
                자격 미달 {view.ineligible.length}건 {showIneligible ? "숨기기" : "보기"}
              </button>
              {showIneligible ? (
                <ul className="mt-2 space-y-1.5">
                  {view.ineligible.map((match) => (
                    <li key={match.program.id} className="card p-3">
                      <div className="flex items-center gap-2">
                        <span className="badge badge-neutral">자격 미달</span>
                        <span className="text-[13px] font-semibold text-slate-600">{match.program.title}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">
                        미통과: {match.checks.filter((c) => c.result === "fail").map((c) => c.label).join(", ") || "기준 확인"}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}

          <div className="mt-4">
            <Disclaimer text={DISCLAIMER_TEXT} compact />
          </div>
        </>
      ) : (
        <div className="mt-3">
          <ProgramBoard matches={derived.matches} board={board} checklists={checklists} />
          <p className="mt-3 text-[11px] text-slate-500">
            희망으로 표시한 공고는 마감이 가까워지면 홈 브리핑에 먼저 올라옵니다.
          </p>
        </div>
      )}
    </div>
  );
}
