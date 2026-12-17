import { ASSET_BANDS, CAR_BANDS, INCOME_BANDS, bandCeiling } from "@/lib/data/bands";
import { dDay } from "@/lib/demo/clock";
import { fmtMoney, fmtMoneyShort } from "@/lib/format";
import type {
  CheckResult,
  DealType,
  Program,
  ProgramCheck,
  ProgramMatch,
  Profile,
  RuleCondition,
  Verdict,
} from "@/lib/types";

export type CheckContext = {
  targetDeposit: number | null;
  targetMonthlyRent: number | null;
  targetPrice: number | null;
  dealType: DealType | null;
  today: string;
};

const DEFAULT_CONTEXT: CheckContext = {
  targetDeposit: null,
  targetMonthlyRent: null,
  targetPrice: null,
  dealType: null,
  today: new Date().toISOString().slice(0, 10),
};

export function getAgeYears(profile: Profile, today: string = new Date().toISOString().slice(0, 10)): number | null {
  if (!profile.birthYear) return null;
  const year = Number(today.slice(0, 4));
  return year - profile.birthYear;
}

function resolvedBandCeiling(field: string, code: string | null): number | null {
  if (!code) return null;
  if (field.startsWith("income")) return bandCeiling(INCOME_BANDS, code);
  if (field === "assetTotal") return bandCeiling(ASSET_BANDS, code);
  if (field === "carValue") return bandCeiling(CAR_BANDS, code);
  return null;
}

function rawValue(condition: RuleCondition, profile: Profile, ctx: CheckContext): unknown {
  switch (condition.field) {
    case "ageYears":
      return getAgeYears(profile, ctx.today);
    case "isHomeless":
      return profile.isHomeless;
    case "householdType":
      return profile.householdType;
    case "marriageStatus":
      return profile.marriageStatus;
    case "incomeCombined":
      return profile.incomeBand.combined ?? profile.incomeBand.self;
    case "incomeSelf":
      return profile.incomeBand.self;
    case "assetTotal":
      return profile.assetBand;
    case "targetDeposit":
      return ctx.targetDeposit;
    case "targetMonthlyRent":
      return ctx.targetMonthlyRent;
    case "targetPrice":
      return ctx.targetPrice;
    case "residenceRegion":
      return profile.residenceRegion;
    case "workRegion":
      return profile.workRegion;
    case "subscriptionAccount":
      return profile.subscriptionAccount;
    case "specialFlags":
      return profile.specialFlags;
    case "carValue":
      return profile.carValueBand;
    case "homelessYears":
      return profile.homelessYears;
    case "dealType":
      return ctx.dealType;
    default:
      return null;
  }
}

function displayMyValue(condition: RuleCondition, profile: Profile, ctx: CheckContext): string {
  const raw = rawValue(condition, profile, ctx);
  switch (condition.field) {
    case "ageYears":
      return raw === null ? "모름" : `만 ${String(raw)}세`;
    case "isHomeless":
      return raw === null ? "모름" : raw ? "무주택" : "주택 보유";
    case "householdType":
      return raw === null ? "모름" : { single: "1인 가구", pre_married: "예비 신혼", newlywed: "신혼", with_children: "자녀 있음", other: "기타" }[String(raw)] ?? String(raw);
    case "marriageStatus":
      return raw === null ? "모름" : { single: "미혼", pre: "결혼 예정", married: "기혼" }[String(raw)] ?? String(raw);
    case "incomeCombined":
    case "incomeSelf": {
      const code = typeof raw === "string" ? raw : null;
      const band = INCOME_BANDS.find((b) => b.code === code);
      return band ? `연소득 ${band.label}` : "모름";
    }
    case "assetTotal": {
      const code = typeof raw === "string" ? raw : null;
      const band = ASSET_BANDS.find((b) => b.code === code);
      return band ? `총자산 ${band.label}` : "모름";
    }
    case "targetDeposit":
      return raw === null ? "모름" : `보증금 ${fmtMoney(Number(raw))}`;
    case "targetMonthlyRent":
      return raw === null ? "모름" : `월세 ${fmtMoney(Number(raw))}`;
    case "targetPrice":
      return raw === null ? "모름" : `매매가 ${fmtMoney(Number(raw))}`;
    case "residenceRegion":
    case "workRegion":
      return raw === null ? "모름" : String(raw);
    case "subscriptionAccount":
      return raw === "yes" ? "가입" : raw === "no" ? "미가입" : "모름";
    case "specialFlags":
      return Array.isArray(raw) && raw.length > 0 ? raw.length + "개 선택" : "해당 없음";
    case "carValue":
      return raw === null ? "모름" : CAR_BANDS.find((b) => b.code === raw)?.label ?? String(raw);
    case "homelessYears":
      return raw === null ? "모름" : `${String(raw)}년`;
    case "dealType":
      return raw === null ? "모름" : { jeonse: "전세", monthly: "월세", sale: "매매" }[String(raw)] ?? String(raw);
    default:
      return "모름";
  }
}

function displayRequired(condition: RuleCondition): string {
  const value = condition.value;
  switch (condition.op) {
    case "between": {
      const [min, max] = value as [number, number];
      return `${min} 이상 ${max} 이하`;
    }
    case "lte":
      return `${fmtMoney(Number(value))} 이하`;
    case "gte":
      return `${fmtMoney(Number(value))} 이상`;
    case "lte_profile_band": {
      const code = String(value);
      const band =
        INCOME_BANDS.find((b) => b.code === code) ?? ASSET_BANDS.find((b) => b.code === code);
      return band ? `${band.label}` : code;
    }
    case "asset_cap":
      return "상품별 순자산 기준 이하";
    case "in":
      return (value as unknown[]).map(String).join(" 또는 ");
    case "includes":
      return (value as unknown[]).map(String).join(" 중 하나");
    case "region_match":
      return ((value as { sidos?: string[] }).sidos ?? []).join(", ");
    case "marriage_within_years":
      return `혼인 ${String(value)}년 이내 또는 결혼 예정`;
    case "eq":
      return value === true ? "해당" : String(value);
    default:
      return String(value);
  }
}

export function assetCapAt(program: Program, today: string): number | null {
  const caps = program.loanParams?.assetCap;
  if (!caps || caps.length === 0) return null;
  const sorted = [...caps].sort((a, b) => (a.applyFrom < b.applyFrom ? -1 : 1));
  let chosen = sorted[0]?.assetMax ?? null;
  for (const cap of sorted) {
    if (today >= cap.applyFrom) chosen = cap.assetMax;
  }
  return chosen;
}

export function evaluateCondition(
  condition: RuleCondition,
  program: Program,
  profile: Profile,
  ctx: CheckContext,
): CheckResult {
  const raw = rawValue(condition, profile, ctx);
  const value = condition.value;

  if (raw === null || raw === undefined) return "unknown";

  switch (condition.op) {
    case "between": {
      const [min, max] = value as [number, number];
      const n = Number(raw);
      if (Number.isNaN(n)) return "unknown";
      if (condition.field === "ageYears" && profile.specialFlags.includes("sme")) {
        // 중소기업 재직 청년은 병역기간을 더해 최대 만 39세까지 인정 (청년 버팀목)
        return n <= 39 ? "pass" : "fail";
      }
      return n >= min && n <= max ? "pass" : "fail";
    }
    case "eq":
      if (typeof value === "boolean") return raw === value ? "pass" : "fail";
      return String(raw) === String(value) ? "pass" : "fail";
    case "lte":
      return Number(raw) <= Number(value) ? "pass" : "fail";
    case "gte":
      return Number(raw) >= Number(value) ? "pass" : "fail";
    case "in":
      return (value as unknown[]).map(String).includes(String(raw)) ? "pass" : "fail";
    case "includes": {
      const mine = Array.isArray(raw) ? raw.map(String) : [String(raw)];
      const wanted = (value as unknown[]).map(String);
      return wanted.some((w) => mine.includes(w)) ? "pass" : "fail";
    }
    case "lte_profile_band": {
      const mine = resolvedBandCeiling(condition.field, String(raw));
      const target = resolvedBandCeiling(condition.field, String(value));
      if (mine === null || target === null) return "unknown";
      return mine <= target ? "pass" : "fail";
    }
    case "asset_cap": {
      const mine = resolvedBandCeiling("assetTotal", String(raw));
      const cap = assetCapAt(program, ctx.today);
      if (mine === null || cap === null) return "unknown";
      return mine <= cap ? "pass" : "fail";
    }
    case "region_match": {
      const cfg = value as { sidos: string[]; useWork?: boolean };
      if (program.region.sido === "ALL" && cfg.sidos.length === 0) return "pass";
      const candidates = [profile.residenceRegion];
      if (cfg.useWork) candidates.push(profile.workRegion);
      const hit = candidates.filter(Boolean).some((r) => cfg.sidos.includes(String(r)));
      return hit ? "pass" : "fail";
    }
    case "marriage_within_years": {
      if (profile.marriageStatus === null) return "unknown";
      if (profile.marriageStatus === "single") return "fail";
      if (profile.marriageStatus === "pre") return "pass";
      const years = Number(value);
      const year = Number(ctx.today.slice(0, 4));
      if (!profile.marriageYear) return "unknown";
      return year - profile.marriageYear <= years ? "pass" : "fail";
    }
    default:
      return "unknown";
  }
}

export function verdictFromChecks(checks: ProgramCheck[]): Verdict {
  const required = checks.filter((c) => c.isRequired);
  if (required.some((c) => c.result === "fail")) return "ineligible";
  const unknown = required.filter((c) => c.result === "unknown").length;
  if (unknown === 0) return "eligible";
  if (unknown === 1) return "likely";
  return "check_needed";
}

export function scoreProgram(
  program: Program,
  verdict: Verdict,
  checks: ProgramCheck[],
  ctx: CheckContext,
  profile: Profile,
): number {
  if (verdict === "ineligible") return 0;
  const base = { eligible: 60, likely: 45, check_needed: 30, ineligible: 0 }[verdict];
  const benefit = 15 * Math.max(0, Math.min(1, program.benefit.normalized));

  const regionHit =
    program.region.sido === "ALL" ||
    [profile.residenceRegion, profile.workRegion]
      .filter(Boolean)
      .some((r) => String(r) === program.region.sido);
  const regionScore = regionHit ? 10 : 0;

  const d = dDay(program.period?.applyEnd, new Date(`${ctx.today}T00:00:00+09:00`));
  const deadlineScore = d !== null && d >= 0 && d <= 14 ? 10 : 0;

  const typeHit = ctx.dealType ? program.dealTypes.includes(ctx.dealType) : false;
  const typeScore = typeHit ? 5 : 0;

  const passBonus = checks.filter((c) => c.result === "pass").length * 0.5;

  return Math.min(100, Math.round(base + benefit + regionScore + deadlineScore + typeScore + passBonus));
}

export function matchProgram(
  program: Program,
  profile: Profile,
  ctx: CheckContext = DEFAULT_CONTEXT,
): ProgramMatch {
  const checks: ProgramCheck[] = program.rules.conditions.map((condition) => ({
    conditionId: condition.id,
    label: condition.label,
    result: evaluateCondition(condition, program, profile, ctx),
    clauseId: condition.clauseId,
    myValue: displayMyValue(condition, profile, ctx),
    required: displayRequired(condition),
    isRequired: condition.required,
    howToCheck: condition.howToCheck,
  }));
  const verdict = verdictFromChecks(checks);
  const score = scoreProgram(program, verdict, checks, ctx, profile);
  const unknownCount = checks.filter((c) => c.isRequired && c.result === "unknown").length;
  const reasons = checks
    .filter((c) => c.result === "pass")
    .slice(0, 3)
    .map((c) => `${c.label} 조건 충족`);
  return {
    program,
    verdict,
    score,
    checks,
    unknownCount,
    dDay: dDay(program.period?.applyEnd, new Date(`${ctx.today}T00:00:00+09:00`)),
    reasons,
  };
}

export function sortMatches(matches: ProgramMatch[]): ProgramMatch[] {
  const order: Record<Verdict, number> = { eligible: 0, likely: 1, check_needed: 2, ineligible: 3 };
  return [...matches].sort((a, b) => {
    if (order[a.verdict] !== order[b.verdict]) return order[a.verdict] - order[b.verdict];
    return b.score - a.score;
  });
}

export function summarizeMatches(matches: ProgramMatch[]): string {
  const eligible = matches.filter((m) => m.verdict === "eligible").length;
  const likely = matches.filter((m) => m.verdict === "likely").length;
  const check = matches.filter((m) => m.verdict === "check_needed").length;
  return `자격 충족 ${eligible}건, 가능성 높음 ${likely}건, 확인 필요 ${check}건`;
}

export function targetDepositLabel(deposit: number | null): string {
  return deposit === null ? "보증금 모름" : `보증금 ${fmtMoneyShort(deposit)} 기준`;
}
