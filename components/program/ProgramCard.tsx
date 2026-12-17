"use client";

import Link from "next/link";
import { DDayBadge, VerdictBadge } from "@/components/common/Badges";
import { CATEGORY_LABELS, fmtMoney } from "@/lib/format";
import type { ProgramMatch, ProgramStatus } from "@/lib/types";

const STATUS_LABELS: Record<ProgramStatus, string> = {
  interest: "관심",
  hope: "희망",
  applied: "신청완료",
  pass: "패스",
};

export function ProgramCard({
  match,
  status,
  onStatus,
}: {
  match: ProgramMatch;
  status?: ProgramStatus;
  onStatus: (status: ProgramStatus) => void;
}) {
  const { program } = match;
  const unknown = match.checks.filter((c) => c.result === "unknown" && c.required);
  const benefit =
    program.loanParams?.maxAmountByRegion?.metro ??
    program.loanParams?.maxAmountByHousehold?.general ??
    program.benefit.maxAmount ??
    0;

  return (
    <article className="card p-3.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <VerdictBadge verdict={match.verdict} />
        <span className="chip">{CATEGORY_LABELS[program.category]}</span>
        {program.isSample ? <span className="badge badge-neutral">샘플 공고</span> : <span className="badge badge-info">2026.12.18 확인</span>}
        <div className="ml-auto flex items-center gap-1">
          <span className="text-[12px] font-bold text-navy-800">적합도 {match.score}</span>
          <DDayBadge dDay={match.dDay} />
        </div>
      </div>

      <Link href={`/app/programs/${program.id}`} className="mt-2 block">
        <h3 className="text-[15px] font-bold text-navy-900">{program.title}</h3>
        <p className="mt-0.5 text-[12px] text-slate-500">{program.agency}</p>
        <p className="mt-1 text-[12px] text-slate-600">
          {benefit > 0 ? `최대 ${fmtMoney(benefit)}` : "혜택은 공고 원문 확인"}
          {benefit > 0 && program.benefit.rateText ? ` / ${program.benefit.rateText}` : ""}
        </p>
      </Link>

      {match.reasons.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1">
          {match.reasons.map((reason) => (
            <span key={reason} className="chip">
              {reason}
            </span>
          ))}
        </div>
      ) : null}

      {unknown.length > 0 ? (
        <p className="mt-2 rounded-lg bg-warn-soft px-2 py-1.5 text-[11px] text-warn">
          확인 필요: {unknown.map((c) => c.label).join(", ")}
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {(["interest", "hope", "pass"] as ProgramStatus[]).map((code) => (
          <button
            key={code}
            type="button"
            aria-pressed={status === code}
            onClick={() => onStatus(code)}
            className={`btn btn-sm ${status === code ? "btn-selected" : "btn-secondary"}`}
          >
            {STATUS_LABELS[code]}
          </button>
        ))}
        <Link href={`/app/programs/${program.id}`} className="btn btn-ghost btn-sm ml-auto">
          자격 판정 보기
        </Link>
      </div>
    </article>
  );
}
