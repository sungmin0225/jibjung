import type { Verdict } from "@/lib/types";
import { VERDICT_LABELS } from "@/lib/format";

export function ModeBadge({ mode }: { mode: "llm" | "rules" }) {
  return mode === "llm" ? (
    <span className="badge badge-info">AI 분석</span>
  ) : (
    <span className="badge badge-neutral">규칙 기반</span>
  );
}

export function VerdictBadge({ verdict }: { verdict: Verdict }) {
  const cls =
    verdict === "eligible"
      ? "badge badge-ok"
      : verdict === "likely"
        ? "badge badge-info"
        : verdict === "check_needed"
          ? "badge badge-warn"
          : "badge badge-neutral";
  const icon = verdict === "eligible" ? "✓" : verdict === "likely" ? "◐" : verdict === "check_needed" ? "!" : "−";
  return (
    <span className={cls}>
      <span aria-hidden>{icon}</span>
      {VERDICT_LABELS[verdict]}
    </span>
  );
}

export function FitBadge({ score }: { score: number }) {
  const cls = score >= 80 ? "badge badge-ok" : score >= 60 ? "badge badge-warn" : "badge badge-neutral";
  return <span className={cls}>적합도 {score}</span>;
}

export function DemoBadge({ children = "데모 샘플" }: { children?: string }) {
  return <span className="badge badge-neutral">{children}</span>;
}

export function NewBadge() {
  return <span className="badge badge-info">NEW</span>;
}

export function DDayBadge({ dDay }: { dDay: number | null }) {
  if (dDay === null) return <span className="badge badge-neutral">상시</span>;
  if (dDay < 0) return <span className="badge badge-neutral">마감</span>;
  if (dDay <= 3) return <span className="badge badge-danger">D-{dDay}</span>;
  if (dDay <= 7) return <span className="badge badge-warn">D-{dDay}</span>;
  return <span className="badge badge-neutral">D-{dDay}</span>;
}

export function FreshnessBadge({ asOf, label }: { asOf: string; label: string }) {
  const days = Math.floor((Date.now() - new Date(`${asOf}T00:00:00+09:00`).getTime()) / 86400000);
  const cls = days <= 7 ? "badge badge-ok" : days <= 30 ? "badge badge-warn" : "badge badge-neutral";
  const text = days <= 7 ? `${asOf} 기준` : days <= 30 ? `${asOf} 기준, 갱신 확인 필요` : `${asOf} 기준, 오래된 정보`;
  return (
    <span className={cls}>
      <span aria-hidden>●</span>
      {label} {text}
    </span>
  );
}
