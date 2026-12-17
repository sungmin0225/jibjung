"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { DDayBadge, ModeBadge, VerdictBadge } from "@/components/common/Badges";
import { EvidenceToggle, type EvidenceItem } from "@/components/common/EvidenceToggle";
import { Disclaimer } from "@/components/common/Disclaimer";
import { useDerived } from "@/lib/hooks/useDerived";
import { useAppStore } from "@/lib/store/useAppStore";
import { matchProgram } from "@/lib/rules/eligibility";
import { templateProgramBrief, type ProgramBriefItem } from "@/lib/rules/programBrief";
import { estimateLoanForProgram, isMetroRegion } from "@/lib/rules/loan";
import { CHECK_LABELS, CATEGORY_LABELS, fmtMoney, periodText } from "@/lib/format";
import { DISCLAIMER_TEXT } from "@/lib/constants";
import type { ProgramStatus } from "@/lib/types";

const STATUSES: Array<{ code: ProgramStatus; label: string }> = [
  { code: "interest", label: "관심" },
  { code: "hope", label: "희망" },
  { code: "applied", label: "신청완료" },
  { code: "pass", label: "패스" },
];

export default function ProgramDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const { derived, loading } = useDerived();
  const board = useAppStore((s) => s.board);
  const checklists = useAppStore((s) => s.checklists);
  const vault = useAppStore((s) => s.vault);
  const setProgramStatus = useAppStore((s) => s.setProgramStatus);
  const toggleDoc = useAppStore((s) => s.toggleDoc);
  const profile = useAppStore((s) => s.profile);
  const conditions = useAppStore((s) => s.conditions);

  const [brief, setBrief] = useState<ProgramBriefItem | null>(null);
  const [mode, setMode] = useState<"llm" | "rules">("rules");
  const [briefState, setBriefState] = useState<"idle" | "loading" | "done">("idle");
  const [requested, setRequested] = useState(false);

  const match = useMemo(() => {
    if (!derived || !id) return null;
    const program = derived.data.programs.find((p) => p.id === id);
    if (!program) return null;
    return matchProgram(program, profile, derived.ctx);
  }, [derived, id, profile]);

  useEffect(() => {
    if (!match || requested) return;
    setRequested(true);
    const local = templateProgramBrief(match);
    setBrief(local);
    setBriefState("loading");
    fetch("/api/match-programs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ programIds: [match.program.id], profile, conditions }),
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { items?: ProgramBriefItem[]; mode?: "llm" | "rules" } | null) => {
        const item = data?.items?.[0];
        if (item) setBrief(item);
        setMode(data?.mode ?? "rules");
        setBriefState("done");
      })
      .catch(() => setBriefState("done"));
  }, [match, profile, conditions, requested]);

  if (loading || !derived) return <div className="p-6 text-sm text-slate-500">공고를 불러오는 중입니다.</div>;
  if (!match) {
    return (
      <div className="p-6">
        <p className="text-sm text-slate-600">공고를 찾을 수 없습니다.</p>
        <Link href="/app/programs" className="btn btn-secondary btn-sm mt-3">
          지원사업으로 돌아가기
        </Link>
      </div>
    );
  }

  const program = match.program;
  const entry = board[program.id];
  const docs = program.requiredDocs;
  const done = checklists[program.id] ?? {};
  const completed = docs.filter((d) => done[d.docId] || vault[d.docId]?.has).length;
  const percent = docs.length > 0 ? Math.round((completed / docs.length) * 100) : 0;
  const loan = program.loanParams
    ? estimateLoanForProgram(program, profile, {
        deposit: conditions.dealType === "sale" ? null : conditions.depositMax,
        salePrice: conditions.dealType === "sale" ? conditions.salePriceMax : null,
        isMetro: isMetroRegion(profile.residenceRegion),
        seniorDebt: 0,
        existingDeposit: 0,
        today: derived.today,
      })
    : null;

  const evidenceItems: EvidenceItem[] = (brief?.evidence ?? []).map((e) => {
    const clause = program.clauses.find((c) => c.clauseId === e.clauseId);
    return { ref: e.clauseId, quote: e.quote, label: clause?.type === "eligibility" ? "자격 조항" : "혜택 조항" };
  });

  return (
    <div className="px-4 py-4 lg:px-0">
      <div className="mb-3 flex items-center gap-2">
        <Link href="/app/programs" className="btn btn-ghost btn-sm">
          ← 지원사업
        </Link>
        <DDayBadge dDay={match.dDay} />
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-3">
          <section className="card card-pad">
            <div className="flex flex-wrap items-center gap-1.5">
              <VerdictBadge verdict={match.verdict} />
              <span className="chip">{CATEGORY_LABELS[program.category]}</span>
              {program.isSample ? <span className="badge badge-neutral">샘플 공고</span> : <span className="badge badge-info">공식 상품안내 확인</span>}
              <span className="badge badge-neutral">적합도 {match.score}</span>
            </div>
            <h1 className="mt-2 text-xl font-extrabold text-navy-900">{program.title}</h1>
            <p className="mt-1 text-[12px] text-slate-500">
              {program.agency}, {periodText(program.period)}
            </p>

            <div className="mt-3 rounded-xl bg-[#f7f9fc] p-3">
              <div className="flex items-center gap-2">
                <p className="text-[12px] font-bold text-navy-800">3줄 요약</p>
                <ModeBadge mode={mode} />
                {briefState === "loading" ? <span className="text-[11px] text-slate-400">정리 중...</span> : null}
              </div>
              {brief ? (
                <ol className="mt-2 space-y-1 text-[13px] leading-relaxed text-slate-700">
                  {brief.summary3.map((line, index) => (
                    <li key={index}>
                      <span className="mr-1.5 font-semibold text-navy-700">{index + 1}.</span>
                      {line}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-2 text-[12px] text-slate-500">요약을 준비하고 있습니다.</p>
              )}
              {brief?.whyFit ? <p className="mt-2 text-[12px] text-ok">{brief.whyFit}</p> : null}
              <EvidenceToggle items={evidenceItems} sourceLabel="근거 조항 보기" />
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {STATUSES.map((status) => (
                <button
                  key={status.code}
                  type="button"
                  aria-pressed={entry?.status === status.code}
                  onClick={() => setProgramStatus(program.id, status.code)}
                  className={`btn btn-sm ${entry?.status === status.code ? "btn-selected" : "btn-secondary"}`}
                >
                  {status.label}
                </button>
              ))}
            </div>
          </section>

          <section className="card card-pad" id="eligibility">
            <h2 className="section-title">자격 판정 표</h2>
            <p className="mt-1 text-[11px] text-slate-500">
              판정은 규칙 엔진이 계산합니다. 모르는 항목은 확인 필요로 표시됩니다.
            </p>
            <div className="mt-3 w-full overflow-x-auto">
              <table className="hidden w-full min-w-[520px] text-[12px] sm:table">
                <thead>
                  <tr className="border-b border-line text-left text-slate-500">
                    <th className="py-2 pr-2 font-medium">조건</th>
                    <th className="py-2 pr-2 font-medium">공고 기준</th>
                    <th className="py-2 pr-2 font-medium">내 정보</th>
                    <th className="py-2 font-medium">결과</th>
                  </tr>
                </thead>
                <tbody>
                  {match.checks.map((check) => (
                    <tr key={check.conditionId} className="border-b border-line/70 align-top">
                      <td className="py-2 pr-2 font-semibold text-navy-900">{check.label}</td>
                      <td className="py-2 pr-2 text-slate-600">{check.required}</td>
                      <td className="py-2 pr-2 text-slate-600">{check.myValue}</td>
                      <td className="py-2">
                        <span
                          className={
                            check.result === "pass"
                              ? "badge badge-ok"
                              : check.result === "fail"
                                ? "badge badge-danger"
                                : "badge badge-warn"
                          }
                        >
                          {CHECK_LABELS[check.result]}
                        </span>
                        {check.result === "unknown" ? (
                          <p className="mt-1 text-[10px] text-slate-500">{check.howToCheck}</p>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="mt-2 divide-y divide-line sm:hidden">
              {match.checks.map((check) => (
                <li key={check.conditionId} className="py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[12px] font-semibold text-navy-900">{check.label}</p>
                    <span
                      className={
                        check.result === "pass"
                          ? "badge badge-ok"
                          : check.result === "fail"
                            ? "badge badge-danger"
                            : "badge badge-warn"
                      }
                    >
                      {CHECK_LABELS[check.result]}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    공고 기준 {check.required}, 내 정보 {check.myValue}
                  </p>
                  {check.result === "unknown" ? <p className="mt-1 text-[11px] text-warn">{check.howToCheck}</p> : null}
                </li>
              ))}
            </ul>
            {brief?.toConfirm && brief.toConfirm.length > 0 ? (
              <div className="mt-3 rounded-xl bg-warn-soft p-3">
                <p className="text-[12px] font-bold text-warn">확인할 항목</p>
                <ul className="mt-1 space-y-1 text-[12px] text-slate-700">
                  {brief.toConfirm.map((item) => (
                    <li key={item.item}>
                      <span className="font-semibold">{item.item}:</span> {item.howToCheck}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>

          <section className="card card-pad" id="checklist">
            <div className="flex items-center justify-between">
              <h2 className="section-title">준비서류 체크리스트</h2>
              <span className="text-[12px] font-semibold text-navy-700">
                {completed} / {docs.length}
              </span>
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-[#eef1f6]">
              <div className="h-2 rounded-full bg-ok" style={{ width: `${percent}%` }} />
            </div>
            <ul className="mt-3 space-y-1.5">
              {docs.map((doc) => {
                const fromVault = vault[doc.docId]?.has;
                const checked = Boolean(done[doc.docId] || fromVault);
                return (
                  <li key={doc.docId}>
                    <label className="flex cursor-pointer items-start gap-2 rounded-lg px-1 py-1.5 hover:bg-[#f8fafc]">
                      <input
                        type="checkbox"
                        className="mt-0.5 h-4 w-4 accent-amber-500"
                        checked={checked}
                        onChange={() => toggleDoc(program.id, doc.docId)}
                      />
                      <span className="text-[13px] text-slate-700">
                        {doc.name}
                        {fromVault ? <span className="ml-1 badge badge-ok">보관함 보유</span> : null}
                        {doc.validDays ? <span className="ml-1 text-[11px] text-slate-400">유효 {doc.validDays}일</span> : null}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
            <Link href="/app/me/docs" className="btn btn-secondary btn-sm mt-3">
              서류 보관함 열기
            </Link>
          </section>

          <Disclaimer text={DISCLAIMER_TEXT} compact />
        </div>

        <aside className="min-w-0 space-y-3">
          <section className="card card-pad">
            <h2 className="section-title">혜택 요약</h2>
            <p className="mt-2 text-[13px] leading-relaxed text-slate-700">
              {program.clauses.find((c) => c.type === "benefit")?.text ?? "공고 원문을 확인하세요."}
            </p>
            {loan ? (
              <div className="mt-3 rounded-xl border border-line p-3 text-[12px]">
                <p className="font-semibold text-navy-800">예상 대출 범위</p>
                <p className="mt-1 text-slate-600">
                  {fmtMoney(loan.estMin)} ~ {fmtMoney(loan.estMax)}
                </p>
                <p className="mt-1 text-slate-600">
                  필요 자기자금 {fmtMoney(loan.ownFundsMin)} ~ {fmtMoney(loan.ownFundsMax)}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">{loan.rateText}</p>
                <details className="mt-2">
                  <summary className="cursor-pointer text-[11px] text-slate-500 underline">계산식 보기</summary>
                  <p className="mt-1 text-[11px] text-slate-500">{loan.formula}</p>
                  <p className="mt-1 text-[11px] text-slate-500">{loan.caveat}</p>
                </details>
              </div>
            ) : null}
          </section>

          <section className="card card-pad">
            <h2 className="section-title">공고 정보</h2>
            <dl className="mt-2 space-y-1 text-[12px]">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">기관</dt>
                <dd className="text-right text-slate-700">{program.agency}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">유형</dt>
                <dd className="text-right text-slate-700">{CATEGORY_LABELS[program.category]}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">일정</dt>
                <dd className="text-right text-slate-700">{periodText(program.period)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">기준일</dt>
                <dd className="text-right text-slate-700">{program.source.verifiedAt ?? program.source.fetchedAt}</dd>
              </div>
            </dl>
            <a
              href={program.source.url}
              target="_blank"
              rel="noreferrer noopener"
              className="btn btn-secondary btn-sm mt-3 w-full"
            >
              원문 보기
            </a>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              공고 원문이 최종 기준입니다. {program.source.name}
            </p>
          </section>

          <section className="card card-pad">
            <h2 className="section-title">이 공고의 다음 단계</h2>
            <ol className="mt-2 space-y-1 text-[12px] text-slate-600">
              <li>1. 확인 필요 항목을 원문에서 확인합니다.</li>
              <li>2. 희망으로 표시하고 서류를 준비합니다.</li>
              <li>3. 마감 전 신청하고 신청완료로 바꿉니다.</li>
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}
