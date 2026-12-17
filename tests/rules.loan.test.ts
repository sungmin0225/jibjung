import { describe, expect, it } from "vitest";
import { estimateLoanForProgram, estimateRate, isMetroRegion } from "@/lib/rules/loan";
import { PERSONAS } from "@/lib/demo/personas";
import type { Program } from "@/lib/types";
import programsJson from "@/public/data/programs/programs.json";

const programs = (programsJson as { programs: Program[] }).programs;
const program = (id: string): Program => {
  const found = programs.find((p) => p.id === id);
  if (!found) throw new Error(`missing ${id}`);
  return found;
};
const today = "2026-12-18";
const [personaA, personaB] = [PERSONAS[0]!, PERSONAS[1]!];

const input = (deposit: number | null, salePrice: number | null = null, isMetro = true) => ({
  deposit,
  salePrice,
  isMetro,
  seniorDebt: 0,
  existingDeposit: 0,
  today,
});

describe("대출 한도 추정", () => {
  it("청년 버팀목은 보증금의 80%와 호당 한도 중 작은 값을 쓴다", () => {
    const estimate = estimateLoanForProgram(program("loan-youth-jeonse"), personaA.profile, input(15000));
    expect(estimate).not.toBeNull();
    // 1.5억 x 80% = 1.2억, 호당 한도 1.5억 → 1.2억
    expect(estimate?.estMax).toBe(12000);
    expect(estimate?.estMin).toBe(8400);
    expect(estimate?.ownFundsMin).toBe(3000);
  });

  it("만 25세 미만 단독세대주는 청년 버팀목 한도가 1억 2천만 원이다", () => {
    const young = { ...personaA.profile, birthYear: 2003 };
    const estimate = estimateLoanForProgram(program("loan-youth-jeonse"), young, input(30000));
    // 한도 1.2억, 보증금 3억 x 80% = 2.4억 → 1.2억
    expect(estimate?.estMax).toBe(12000);
    expect(estimate?.formula).toContain("호당 한도");
  });

  it("일반 버팀목은 70% 비율이 적용된다", () => {
    const estimate = estimateLoanForProgram(program("loan-general-jeonse"), personaA.profile, input(15000));
    expect(estimate?.estMax).toBe(10500);
  });

  it("신혼부부 전세자금은 수도권 한도 2억 5천만 원과 보증금 80%를 비교한다", () => {
    const estimate = estimateLoanForProgram(program("loan-newlywed-jeonse"), personaB.profile, input(40000));
    // 보증금 4억 x 80% = 3.2억, 호당 한도 2.5억 → 2.5억
    expect(estimate?.estMax).toBe(25000);
    const nonMetro = estimateLoanForProgram(program("loan-newlywed-jeonse"), personaB.profile, input(40000, null, false));
    // 수도권 외 한도 1.6억
    expect(nonMetro?.estMax).toBe(16000);
  });

  it("디딤돌은 호당 한도, 매매가, LTV에서 선순위를 뺀 금액 중 작은 값이다", () => {
    const estimate = estimateLoanForProgram(program("loan-didimdol"), personaA.profile, {
      ...input(null, 45000),
      seniorDebt: 5000,
      existingDeposit: 0,
    });
    // 4.5억 x 70% = 3.15억 - 0.5억 = 2.65억, 호당 한도 2억 → 2억
    expect(estimate?.estMax).toBe(20000);
    expect(estimate?.formula).toContain("LTV");
  });

  it("신혼가구는 디딤돌 호당 한도가 3억 2천만 원이다", () => {
    const estimate = estimateLoanForProgram(program("loan-didimdol"), personaB.profile, {
      ...input(null, 60000),
      seniorDebt: 0,
      existingDeposit: 0,
    });
    // 6억 x 70% = 4.2억, 신혼 한도 3.2억 → 3.2억
    expect(estimate?.estMax).toBe(32000);
  });

  it("보증금이 없으면 전세 상품 추정을 만들지 않는다", () => {
    const estimate = estimateLoanForProgram(program("loan-youth-jeonse"), personaA.profile, input(null));
    expect(estimate).toBeNull();
  });

  it("금리표에서 소득 구간에 맞는 기본금리를 찾는다", () => {
    const youth = program("loan-youth-jeonse");
    expect(estimateRate(youth.loanParams!, 2000)).toBe(2.2);
    expect(estimateRate(youth.loanParams!, 3000)).toBe(2.5);
    expect(estimateRate(youth.loanParams!, 7500)).toBe(3.3);
  });

  it("수도권 판정은 서울, 경기, 인천만 참으로 본다", () => {
    expect(isMetroRegion("서울")).toBe(true);
    expect(isMetroRegion("경기")).toBe(true);
    expect(isMetroRegion("부산")).toBe(false);
    expect(isMetroRegion(null)).toBe(true);
  });
});
