/**
 * AI 출력 후처리 가드
 * - 단정 표현 완화
 * - 근거 ref 존재 검사
 * - 가운뎃점 금지 규칙 적용
 */
const BANNED_PHRASES: Array<[RegExp, string]> = [
  [/반드시\s*승인(됩니다)?/g, "승인될 수 있습니다"],
  [/100%\s*(가능|보장)/g, "가능성이 있습니다"],
  [/안전합니다/g, "위험 요소를 확인할 필요가 있습니다"],
  [/문제\s*없습니다/g, "확인이 필요합니다"],
  [/문제없습니다/g, "확인이 필요합니다"],
  [/보장합니다/g, "보장되지 않을 수 있습니다"],
  [/확실합니다/g, "확인해 보시는 것이 좋습니다"],
];

export function soften(text: string): string {
  let output = text;
  for (const [pattern, replacement] of BANNED_PHRASES) {
    output = output.replace(pattern, replacement);
  }
  // UI 규칙: 가운뎃점 대신 쉼표를 쓴다.
  output = output.replace(/[·ㆍ•]/g, ", ");
  return output;
}

export function softenDeep<T>(value: T): T {
  if (typeof value === "string") return soften(value) as unknown as T;
  if (Array.isArray(value)) return value.map((item) => softenDeep(item)) as unknown as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      out[key] = softenDeep(item);
    }
    return out as T;
  }
  return value;
}

/** 허용된 ref만 남긴다. 근거가 모두 사라진 위험 항목은 버린다. */
export function filterEvidence<T extends { evidence?: Array<{ ref: string }> }>(
  items: T[],
  allowedRefs: Set<string>,
): T[] {
  const result: T[] = [];
  for (const item of items) {
    if (!item.evidence || item.evidence.length === 0) {
      result.push(item);
      continue;
    }
    const kept = item.evidence.filter((e) => allowedRefs.has(e.ref));
    if (kept.length === 0 && "riskId" in item) continue;
    result.push({ ...item, evidence: kept });
  }
  return result;
}

/** 규칙 값이 있으면 AI 값으로 덮어쓰지 못하게 한다. */
export function keepRuleNumber(ruleValue: number, aiValue: unknown): number {
  return typeof aiValue === "number" && Number.isFinite(aiValue) ? ruleValue : ruleValue;
}
