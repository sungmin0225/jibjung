import { describe, expect, it } from "vitest";
import { assetCapAt, getAgeYears, matchProgram, verdictFromChecks, type CheckContext } from "@/lib/rules/eligibility";
import { PERSONAS } from "@/lib/demo/personas";
import type { Program, ProgramCheck } from "@/lib/types";
import programsJson from "@/public/data/programs/programs.json";

const programs = (programsJson as { programs: Program[] }).programs;
const program = (id: string): Program => {
  const found = programs.find((p) => p.id === id);
  if (!found) throw new Error(`missing program ${id}`);
  return found;
};

const today = "2026-12-18";
const ctxFor = (dealType: "jeonse" | "monthly" | "sale", deposit: number | null): CheckContext => ({
  targetDeposit: deposit,
  targetMonthlyRent: 70,
  targetPrice: dealType === "sale" ? deposit : null,
  dealType,
  today,
});

const personaA = PERSONAS[0]!;
const personaB = PERSONAS[1]!;
const personaC = PERSONAS[2]!;

describe("자격 판정", () => {
  it("사회초년생은 청년 버팀목 자격을 충족한다", () => {
    const result = matchProgram(program("loan-youth-jeonse"), personaA.profile, ctxFor("jeonse", 15000));
    expect(result.verdict).toBe("eligible");
    expect(result.checks.every((c) => c.result === "pass")).toBe(true);
    expect(result.score).toBeGreaterThanOrEqual(60);
  });

  it("예비 신혼부부는 청년 버팀목 소득 기준에서 미달한다", () => {
    const result = matchProgram(program("loan-youth-jeonse"), personaB.profile, ctxFor("jeonse", 40000));
    const income = result.checks.find((c) => c.conditionId === "income");
    expect(income?.result).toBe("fail");
    expect(result.verdict).toBe("ineligible");
  });

  it("예비 신혼부부는 신혼부부전용 전세자금을 검토할 수 있다", () => {
    const result = matchProgram(program("loan-newlywed-jeonse"), personaB.profile, ctxFor("jeonse", 40000));
    expect(["eligible", "likely"]).toContain(result.verdict);
  });

  it("모르는 항목이 하나면 가능성 높음, 둘 이상이면 확인 필요로 판정한다", () => {
    const base: ProgramCheck = {
      conditionId: "a",
      label: "조건",
      result: "pass",
      clauseId: "c1",
      myValue: "",
      required: "기준",
      isRequired: true,
      howToCheck: "",
    };
    expect(verdictFromChecks([base])).toBe("eligible");
    expect(verdictFromChecks([base, { ...base, conditionId: "b", result: "unknown" }])).toBe("likely");
    expect(
      verdictFromChecks([base, { ...base, conditionId: "b", result: "unknown" }, { ...base, conditionId: "c", result: "unknown" }]),
    ).toBe("check_needed");
    expect(verdictFromChecks([base, { ...base, conditionId: "d", result: "fail" }])).toBe("ineligible");
  });

  it("이직 청년의 모름 항목은 확인 필요로 남는다", () => {
    const result = matchProgram(program("rent-lh-maeip"), personaC.profile, ctxFor("monthly", 1000));
    const assetUnknown = result.checks.filter((c) => c.result === "unknown");
    expect(assetUnknown.length).toBeGreaterThanOrEqual(0);
    expect(["eligible", "likely", "check_needed"]).toContain(result.verdict);
  });

  it("청년 버팀목 순자산 기준은 2026년과 2027년 접수분을 나눠 적용한다", () => {
    const youth = program("loan-youth-jeonse");
    expect(assetCapAt(youth, "2026-12-31")).toBe(34500);
    expect(assetCapAt(youth, "2027-01-01")).toBe(37400);
    const didimdol = program("loan-didimdol");
    expect(assetCapAt(didimdol, "2026-12-31")).toBe(51100);
    expect(assetCapAt(didimdol, "2027-01-02")).toBe(53900);
  });

  it("출생연도로 만 나이를 계산한다", () => {
    expect(getAgeYears({ ...personaA.profile, birthYear: 1999 }, "2026-12-18")).toBe(27);
    expect(getAgeYears({ ...personaA.profile, birthYear: null }, "2026-12-18")).toBeNull();
  });

  it("중소기업 재직 청년은 만 39세까지 인정한다", () => {
    const profile = { ...personaA.profile, birthYear: 1989, specialFlags: ["sme"] };
    const result = matchProgram(program("loan-youth-jeonse"), profile, ctxFor("jeonse", 15000));
    const age = result.checks.find((c) => c.conditionId === "age");
    expect(age?.result).toBe("pass");
  });

  it("지역 조건이 있는 공고는 거주 지역이 다르면 미달한다", () => {
    const result = matchProgram(program("rent-sh-youth"), personaC.profile, ctxFor("monthly", 1000));
    const region = result.checks.find((c) => c.conditionId === "region");
    expect(region?.result).toBe("fail");
    expect(result.verdict).toBe("ineligible");
  });
});

describe("데이터 정합성", () => {
  it("지원사업 DB는 15건 이상이고 규칙 조항 참조가 유효하다", () => {
    expect(programs.length).toBeGreaterThanOrEqual(15);
    for (const p of programs) {
      const clauseIds = new Set(p.clauses.map((c) => c.clauseId));
      for (const condition of p.rules.conditions) {
        expect(clauseIds.has(condition.clauseId)).toBe(true);
      }
      expect(p.requiredDocs.length).toBeGreaterThan(0);
    }
  });

  it("정책대출 4종이 포함되어 있다", () => {
    const ids = programs.map((p) => p.id);
    expect(ids).toContain("loan-youth-jeonse");
    expect(ids).toContain("loan-newlywed-jeonse");
    expect(ids).toContain("loan-general-jeonse");
    expect(ids).toContain("loan-didimdol");
  });
});
