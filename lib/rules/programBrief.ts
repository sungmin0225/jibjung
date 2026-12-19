import { fmtMoney } from "@/lib/format";
import { periodText } from "@/lib/format";
import type { ProgramMatch } from "@/lib/types";

export type ProgramBriefItem = {
  programId: string;
  headline: string;
  summary3: string[];
  whyFit: string;
  toConfirm: Array<{ item: string; howToCheck: string }>;
  evidence: Array<{ clauseId: string; quote: string }>;
};

export function templateProgramBrief(match: ProgramMatch): ProgramBriefItem {
  const { program, checks } = match;
  const eligibility = program.clauses.find((c) => c.type === "eligibility");
  const benefit = program.clauses.find((c) => c.type === "benefit");
  const schedule = program.clauses.find((c) => c.type === "schedule");
  const passLabels = checks.filter((c) => c.result === "pass").map((c) => c.label);
  const unknown = checks.filter((c) => c.result === "unknown");

  const summary3 = [
    eligibility ? eligibility.text.slice(0, 80) : "대상: 공고 원문 확인 필요",
    benefit ? benefit.text.slice(0, 80) : `혜택: ${program.benefit.rateText ?? "공고 원문 확인 필요"}`,
    schedule ? schedule.text.slice(0, 80) : periodSentence(program.period),
  ];

  return {
    programId: program.id,
    headline: program.title,
    summary3,
    whyFit: passLabels.length > 0 ? `${passLabels.join(", ")} 조건 충족` : "내 조건과 맞는 항목을 확인하세요.",
    toConfirm: unknown.map((c) => ({
      item: c.label,
      howToCheck: c.howToCheck || "공고 원문에서 해당 자격을 확인하세요.",
    })),
    evidence: checks
      .map((c) => {
        const clause = program.clauses.find((cl) => cl.clauseId === c.clauseId);
        return clause ? { clauseId: clause.clauseId, quote: clause.text.slice(0, 120) } : null;
      })
      .filter((v): v is { clauseId: string; quote: string } => v !== null)
      .slice(0, 4),
  };
}

function periodSentence(period?: { announcedAt?: string; applyStart?: string; applyEnd?: string }): string {
  if (!period) return "상시 신청 가능";
  if (period.applyStart && period.applyEnd) {
    return `접수 기간: ${period.applyStart} ~ ${period.applyEnd}`;
  }
  return `${period.announcedAt} 공고`;
}

export function programBenefitText(match: ProgramMatch): string {
  const program = match.program;
  if (program.loanParams) {
    const limit = program.loanParams.maxAmountByRegion?.metro ?? program.loanParams.maxAmountByHousehold?.general;
    return `최대 ${fmtMoney(limit ?? 0)} / ${program.benefit.rateText ?? ""}`.trim();
  }
  return program.benefit.rateText ?? "공고 원문 확인";
}
