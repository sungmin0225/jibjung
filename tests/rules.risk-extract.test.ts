import { describe, expect, it } from "vitest";
import { detectRisks, buildQuestions, CHECKLIST_TEMPLATE } from "@/lib/rules/risk";
import { extractListing, parseKoreanAmount } from "@/lib/extract/listingText";
import { fitScore } from "@/lib/rules/score";
import { passesHardFilters } from "@/lib/rules/filter";
import { listingSchema } from "@/lib/schemas/app";
import { PERSONAS } from "@/lib/demo/personas";
import { runRulesAnalysis, extractedFromListing } from "@/lib/analyze/run";
import type { Listing, Program, Station } from "@/lib/types";
import listingsJson from "@/public/data/listings/sample.json";
import stationsJson from "@/public/data/stations.json";
import programsJson from "@/public/data/programs/programs.json";

const listings = (listingsJson as { listings: Listing[] }).listings;
const stations = (stationsJson as { stations: Station[] }).stations;
const programs = (programsJson as { programs: Program[] }).programs;
const [personaA] = [PERSONAS[0]!];

describe("매물 텍스트 추출", () => {
  it("억 단위 금액을 만원으로 바꾼다", () => {
    expect(parseKoreanAmount("1억 3,500")).toBe(13500);
    expect(parseKoreanAmount("전세 1억 3,500만 원")).toBe(13500);
    expect(parseKoreanAmount("1억3천")).toBe(13000);
    expect(parseKoreanAmount("13,500만")).toBe(13500);
    expect(parseKoreanAmount("12만")).toBe(12);
  });

  it("전세 설명에서 보증금, 면적, 층, 관리비를 뽑는다", () => {
    const result = extractListing(
      "역 7분 거리 오피스텔 전세 1억 3,500만 원. 전용 23㎡, 8층, 관리비 12만 원. 즉시 입주 가능. 특약: 현 시설 상태로 계약하며 수리는 임차인 부담.",
    );
    expect(result.dealType).toBe("jeonse");
    expect(result.deposit).toBe(13500);
    expect(result.areaM2).toBe(23);
    expect(result.floor).toBe("8층");
    expect(result.maintenanceFee).toBe(12);
    expect(result.buildingType).toBe("officetel");
    expect(result.specialTerms.length).toBeGreaterThan(0);
  });

  it("1000/60 표기를 월세로 읽는다", () => {
    const result = extractListing("월세 1000/60, 전용 25㎡, 3층");
    expect(result.deposit).toBe(1000);
    expect(result.monthlyRent).toBe(60);
    expect(result.dealType).toBe("monthly");
  });

  it("평 단위 면적을 ㎡로 바꾼다", () => {
    const result = extractListing("전세 2억, 7평, 2층");
    expect(result.areaM2).toBeCloseTo(23.1, 1);
  });
});

describe("위험 신호 규칙", () => {
  const baseExtracted = extractListing("전세 1억 3,500만 원, 23㎡, 8층, 관리비 12만 원");

  it("매매 시세가 없으면 전세가율 확인 불가를 표시한다", () => {
    const risks = detectRisks({ extracted: baseExtracted, rawText: "", moveInBy: null });
    expect(risks.some((r) => r.id === "R1u" && r.status === "unknown" && r.level === "medium")).toBe(true);
  });

  it("보증금이 매매 시세의 80%를 넘으면 높은 위험으로 표시한다", () => {
    const extracted = { ...baseExtracted, userKnown: { marketSalePrice: 16000 } };
    const risks = detectRisks({ extracted, rawText: "", moveInBy: null });
    const r1 = risks.find((r) => r.id === "R1");
    expect(r1?.level).toBe("high");
    expect(r1?.status).toBe("confirmed");
  });

  it("위반건축물 문구를 찾으면 위험으로 표시한다", () => {
    const risks = detectRisks({ extracted: baseExtracted, rawText: "건축물대장에 위반건축물 표시가 있습니다", moveInBy: null });
    expect(risks.some((r) => r.id === "R3")).toBe(true);
  });

  it("불리한 특약 키워드를 잡아낸다", () => {
    const extracted = { ...baseExtracted, specialTerms: ["현 시설 상태로 계약하며 수리는 임차인 부담"] };
    const risks = detectRisks({ extracted, rawText: "", moveInBy: null });
    const r5 = risks.find((r) => r.id === "R5");
    expect(r5?.status).toBe("inferred");
    expect(r5?.evidence.length).toBeGreaterThan(0);
  });

  it("입주일이 희망 시기보다 늦으면 알려준다", () => {
    const extracted = { ...baseExtracted, moveInDate: "2027-06-01" };
    const risks = detectRisks({ extracted, rawText: "", moveInBy: "2027-03-31" });
    expect(risks.some((r) => r.id === "R7")).toBe(true);
  });

  it("질문 세트는 최소 5개에서 최대 10개이고 기본 질문을 포함한다", () => {
    const questions = buildQuestions([]);
    expect(questions.length).toBeGreaterThanOrEqual(5);
    expect(questions.length).toBeLessThanOrEqual(10);
    expect(questions.some((q) => q.q.includes("등기부등본"))).toBe(true);
    expect(CHECKLIST_TEMPLATE.beforeContract.length).toBeGreaterThan(0);
  });
});

describe("적합도 점수와 필터", () => {
  it("예산 안 매물은 후보가 되고 점수 근거를 남긴다", () => {
    const listing = listings.find(
      (l) =>
        l.dealType === "jeonse" &&
        l.deposit <= personaA.conditions.depositMax &&
        ["officetel", "villa"].includes(l.buildingType) &&
        l.nearestStation.distanceM <= personaA.conditions.radiusKm * 1000,
    )!;
    const result = passesHardFilters(listing, personaA.conditions, stations);
    expect(result.pass).toBe(true);
    const fit = fitScore(listing, personaA.conditions, result.distanceKm, null);
    expect(fit.score).toBeGreaterThanOrEqual(50);
    expect(fit.chips.length).toBeGreaterThan(0);
  });

  it("반경 밖 매물은 필터에서 제외된다", () => {
    const listing = listings.find((l) => l.nearestStation.distanceM > 3000)!;
    const result = passesHardFilters(listing, { ...personaA.conditions, radiusKm: 0.5 }, stations);
    expect(result.pass).toBe(false);
  });

  it("위반건축물 태그가 있으면 점수에 감점이 적용된다", () => {
    const listing = { ...listings[0]!, scenarioTags: ["violation_building"], deposit: 13000, dealType: "jeonse" as const };
    const fit = fitScore(listing, personaA.conditions, 0.5, null);
    expect(fit.breakdown.penalty).toBeGreaterThanOrEqual(20);
    expect(fit.chips).toContain("위반건축물 표시 있음");
  });

  it("샘플 매물 데이터는 스키마를 통과하고 120건 이상이다", () => {
    expect(listings.length).toBeGreaterThanOrEqual(120);
    for (const listing of listings.slice(0, 50)) {
      expect(listingSchema.safeParse(listing).success).toBe(true);
    }
    const risky = listings.filter((l) => !l.scenarioTags.includes("good_fit")).length;
    expect(risky / listings.length).toBeGreaterThan(0.3);
  });
});

describe("분석 파이프라인 (규칙 모드)", () => {
  it("샘플 매물을 규칙만으로 끝까지 분석한다", () => {
    const listing = listings.find((l) => l.id === personaA.sampleListingId)!;
    const result = runRulesAnalysis({
      extracted: extractedFromListing(listing),
      rawText: listing.description,
      conditions: personaA.conditions,
      profile: personaA.profile,
      programs,
      stations,
      marketStats: { medianDeposit: 13000, asOf: "2026-11-30", sampleCount: 12 },
      today: "2026-12-18",
    });
    expect(result.mode).toBe("rules");
    expect(result.fit.score).toBeGreaterThan(0);
    expect(result.loan.length).toBeGreaterThan(0);
    expect(result.risks.length).toBeGreaterThan(0);
    expect(result.questions.length).toBeGreaterThanOrEqual(5);
    expect(result.checklist.beforeContract.length).toBeGreaterThan(0);
    expect(result.oneLine.length).toBeGreaterThan(0);
  });
});
