"use client";

import { useState } from "react";
import { ModeBadge } from "@/components/common/Badges";
import { Disclaimer } from "@/components/common/Disclaimer";
import { EvidenceToggle } from "@/components/common/EvidenceToggle";
import { fmtMoney } from "@/lib/format";
import { DISCLAIMER_TEXT } from "@/lib/constants";
import type { AnalysisResult, ExtractedListing } from "@/lib/types";

const LEVEL_LABELS = { high: "높음", medium: "중간", low: "낮음" } as const;
const STATUS_LABELS = { confirmed: "확인됨", inferred: "추정", unknown: "확인 필요" } as const;

export function ResultSections({
  result,
  extracted,
  onSave,
  saved,
}: {
  result: AnalysisResult;
  extracted: ExtractedListing;
  onSave: () => void;
  saved: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const questionsText = result.questions.map((q, index) => `${index + 1}. ${q.q}`).join("\n");

  const copyQuestions = async () => {
    try {
      await navigator.clipboard.writeText(questionsText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-3">
      <section className="card card-pad">
        <div className="flex items-center gap-2">
          <ModeBadge mode={result.mode} />
          <span className="badge badge-neutral">참고 정보, 계약 판단 아님</span>
        </div>
        {result.mode === "rules" ? (
          <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
            AI 설명을 잠시 불러오지 못해 규칙 기반으로 정리했어요. 계산 결과는 같습니다.
          </p>
        ) : null}
        <p className="mt-2 text-[15px] font-bold leading-relaxed text-navy-900">{result.oneLine}</p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-[12px] sm:grid-cols-4">
          <div className="rounded-lg bg-panel p-2">
            <p className="text-slate-500">보증금</p>
            <p className="font-semibold text-navy-800">{extracted.deposit ? fmtMoney(extracted.deposit) : "미입력"}</p>
          </div>
          <div className="rounded-lg bg-panel p-2">
            <p className="text-slate-500">월세</p>
            <p className="font-semibold text-navy-800">{extracted.monthlyRent ? `${extracted.monthlyRent}만 원` : "없음"}</p>
          </div>
          <div className="rounded-lg bg-panel p-2">
            <p className="text-slate-500">면적</p>
            <p className="font-semibold text-navy-800">{extracted.areaM2 ? `${Math.round(extracted.areaM2 * 10) / 10}㎡` : "미입력"}</p>
          </div>
          <div className="rounded-lg bg-panel p-2">
            <p className="text-slate-500">관리비</p>
            <p className="font-semibold text-navy-800">{extracted.maintenanceFee ? `${extracted.maintenanceFee}만 원` : "미입력"}</p>
          </div>
        </div>
      </section>

      <section className="card card-pad">
        <div className="flex items-center justify-between">
          <h2 className="section-title">1. 내 조건 적합도</h2>
          <span className="text-[15px] font-extrabold text-navy-800">{result.fit.score}점</span>
        </div>
        <div className="mt-2 h-2 w-full rounded-full bg-panel-strong">
          <div
            className="h-2 rounded-full"
            style={{
              width: `${result.fit.score}%`,
              background: result.fit.score >= 80 ? "#0d9488" : result.fit.score >= 60 ? "#f59e0b" : "#94a3b8",
            }}
          />
        </div>
        <p className="mt-2 text-[13px] leading-relaxed text-slate-700">{result.fit.explanation}</p>
        <div className="mt-2 flex flex-wrap gap-1">
          {result.fit.chips.map((chip, index) => (
            <span key={`${chip}-${index}`} className="chip">
              {chip}
            </span>
          ))}
        </div>
      </section>

      <section className="card card-pad">
        <h2 className="section-title">2. 예상 대출과 자기자금</h2>
        {result.loan.length === 0 ? (
          <p className="mt-2 text-[13px] text-slate-600">
            계산할 수 있는 대출 상품이 없습니다. 보증금이나 내 정보의 소득 구간을 입력해 보세요.
          </p>
        ) : (
          <ul className="mt-2 space-y-2">
            {result.loan.map((loan) => {
              const explanation = result.loanExplanations.find((l) => l.productId === loan.productId);
              return (
                <li key={loan.productId} className="rounded-xl border border-line p-3">
                  <p className="text-[13px] font-bold text-navy-900">{loan.title}</p>
                  <p className="mt-1 text-[13px] text-slate-700">
                    한도 {fmtMoney(loan.estMin)} ~ {fmtMoney(loan.estMax)}
                  </p>
                  <p className="text-[12px] text-slate-600">
                    필요 자기자금 {fmtMoney(loan.ownFundsMin)} ~ {fmtMoney(loan.ownFundsMax)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">{loan.rateText}</p>
                  {explanation ? <p className="mt-1 text-[12px] leading-relaxed text-slate-600">{explanation.explanation}</p> : null}
                  <details className="mt-1">
                    <summary className="cursor-pointer text-[11px] text-slate-500 underline">계산식과 주의사항</summary>
                    <p className="mt-1 text-[11px] text-slate-500">{loan.formula}</p>
                    <p className="mt-1 text-[11px] text-slate-500">{explanation?.caveat ?? loan.caveat}</p>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-2 text-[11px] text-slate-500">
          규칙 엔진의 추정 범위입니다. 실제 한도는 금융기관과 보증기관 심사로 정해집니다.
        </p>
      </section>

      <section className="card card-pad">
        <h2 className="section-title">3. 주의할 점</h2>
        <ul className="mt-2 space-y-2">
          {result.risks.map((risk) => (
            <li key={risk.id} className="rounded-xl border border-line p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={
                    risk.level === "high" ? "badge badge-danger" : risk.level === "medium" ? "badge badge-warn" : "badge badge-neutral"
                  }
                >
                  {LEVEL_LABELS[risk.level]}
                </span>
                <span className="badge badge-neutral">{STATUS_LABELS[risk.status]}</span>
                <p className="text-[13px] font-bold text-navy-900">{risk.title}</p>
              </div>
              <p className="mt-1.5 text-[12px] leading-relaxed text-slate-700">{risk.why}</p>
              <p className="mt-1 text-[12px] leading-relaxed text-slate-600">
                <span className="font-semibold text-navy-700">확인 방법: </span>
                {risk.howToCheck}
              </p>
              <EvidenceToggle items={risk.evidence} sourceLabel="근거" />
            </li>
          ))}
          {result.risks.length === 0 ? <li className="text-[13px] text-slate-600">표시할 위험 신호가 없습니다.</li> : null}
        </ul>
      </section>

      <section className="card card-pad">
        <h2 className="section-title">4. 준비할 서류와 체크리스트</h2>
        <div className="mt-2 grid gap-3 sm:grid-cols-3">
          {[
            { key: "beforeContract", label: "계약 전", items: result.checklist.beforeContract },
            { key: "atContract", label: "계약 당일", items: result.checklist.atContract },
            { key: "beforeBalance", label: "잔금 전", items: result.checklist.beforeBalance },
          ].map((group) => (
            <div key={group.key} className="rounded-xl bg-panel p-3">
              <p className="text-[12px] font-bold text-navy-800">{group.label}</p>
              <ul className="mt-1.5 space-y-1 text-[12px] text-slate-600">
                {group.items.map((item) => (
                  <li key={item} className="flex gap-1.5">
                    <span className="text-slate-400">□</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="card card-pad">
        <div className="flex items-center justify-between gap-2">
          <h2 className="section-title">5. 중개사에게 물어볼 질문</h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={copyQuestions}>
            {copied ? "복사됨" : "전체 복사"}
          </button>
        </div>
        <ol className="mt-2 space-y-2">
          {result.questions.map((question, index) => (
            <li key={question.q} className="rounded-lg border border-line p-2.5">
              <p className="text-[13px] leading-relaxed text-slate-800">
                <span className="mr-1 font-bold text-navy-700">{index + 1}.</span>
                {question.q}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">{question.why}</p>
            </li>
          ))}
        </ol>
      </section>

      {result.unknowns.length > 0 ? (
        <section className="card card-pad">
          <h2 className="section-title">판단에 필요한 미확인 정보</h2>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {result.unknowns.map((item) => (
              <li key={item} className="chip">
                {item}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary" onClick={onSave} disabled={saved}>
          {saved ? "저장됨" : "분석 결과 저장"}
        </button>
        <a href="#analyze-top" className="btn btn-secondary">
          다시 분석하기
        </a>
      </div>

      <Disclaimer text={DISCLAIMER_TEXT} />
    </div>
  );
}
