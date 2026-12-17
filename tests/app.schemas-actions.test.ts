import { describe, expect, it } from "vitest";
import { analysisRequestSchema, briefingRequestSchema, conditionsSchema, profileSchema } from "@/lib/schemas/app";
import { buildActionCandidates, pickFallbackActions } from "@/lib/rules/actions";
import { templateProgramBrief } from "@/lib/rules/programBrief";
import { soften, softenDeep, filterEvidence } from "@/lib/ai/guard";
import { mergeListingAnalysis } from "@/lib/ai/merge";
import { PERSONAS } from "@/lib/demo/personas";
import { matchProgram } from "@/lib/rules/eligibility";
import { runRulesAnalysis, extractedFromListing } from "@/lib/analyze/run";
import type { BoardEntry, Program } from "@/lib/types";
import programsJson from "@/public/data/programs/programs.json";
import listingsJson from "@/public/data/listings/sample.json";
import stationsJson from "/public/data/stations.json";

const programs = (programsJson as { programs: Program[] }).programs;
const listings = (listingsJson as { listings: import("@/lib/types").Listing[] }).listings;
const stations = (stationsJson as { stations: import("@/lib/types").Station[] }).stations;
const [personaA] = [PERSONAS[0]!];

describe("입력 스키마 검증", () => {
  it("기본 조건은 통과하고 범위를 벗어난 반경은 거절한다", () => {
    expect(conditionsSchema.safeParse(personaA.conditions).success).toBe(true);
    expect(conditionsSchema.safeParse({ ...personaA.conditions, radiusKm: 9 }).success).toBe(false);
    expect(conditionsSchema.safeParse({ ...personaA.conditions, anchors: [] }).success).toBe(false);
  });

  it("자격 프로필은 모름(null)을 허용한다", () => {
    expect(profileSchema.safeParse(personaA.profile).success).toBe(true);
    expect(profileSchema.safeParse({ ...personaA.profile, assetBand: null, birthYear: null }).success).toBe(true);
  });

  it("분석 요청의 매물 설명은 4000자를 넘으면 거절한다", () => {
    const request = {
      source: { rawText: "가".repeat(5000) },
      extracted: extractedFromListing(listings[0]!),
      conditions: personaA.conditions,
      profile: personaA.profile,
    };
    expect(analysisRequestSchema.safeParse(request).success).toBe(false);
    expect(analysisRequestSchema.safeParse({ ...request, source: { rawText: "가".repeat(100) } }).success).toBe(true);
  });

  it("브리핑 요청은 후보 없이도 형식을 만족해야 한다", () => {
    const payload = {
      today: "2026-12-18",
      personaLabel: "사회초년생",
      conditionsSummary: "신도림역 반경 2km",
      candidates: [],
      counts: { newListings: 0, newPrograms: 0, hopeBoard: 0, savedListings: 0 },
    };
    expect(briefingRequestSchema.safeParse(payload).success).toBe(true);
    expect(briefingRequestSchema.safeParse({ ...payload, candidates: [{ candidateId: "x" }] }).success).toBe(false);
  });
});

describe("브리핑 후보 규칙", () => {
  const deadlineProgram = { ...programs.find((p) => p.period?.applyEnd === "2026-12-24")! };
  deadlineProgram.period = { ...deadlineProgram.period!, applyEnd: "2026-12-21" };
  const match = matchProgram(deadlineProgram, personaA.profile, {
    targetDeposit: 15000,
    targetMonthlyRent: null,
    targetPrice: null,
    dealType: "jeonse",
    today: "2026-12-18",
  });
  const board: Record<string, BoardEntry> = {
    [match.program.id]: { programId: match.program.id, status: "hope", updatedAt: "2026-12-18T00:00:00Z" },
  };

  it("희망 공고 마감 D-3 이내에 서류가 남으면 우선순위 100이 된다", () => {
    const candidates = buildActionCandidates({
      today: "2026-12-18",
      matches: [match],
      listings: [],
      board,
      checklists: {},
      vault: {},
      profile: personaA.profile,
      savedListingIds: [],
      analyzedListingIds: [],
      docDefs: [],
      radiusKm: 2,
      newProgramIds: [],
    });
    const deadlineDocs = candidates.find((c) => c.type === "deadline_docs");
    expect(deadlineDocs).toBeDefined();
    expect(deadlineDocs?.priority).toBe(100);
    expect(candidates[0]?.type).toBe("deadline_docs");
  });

  it("후보가 없으면 모름 항목 보완을 제안한다", () => {
    const candidates = buildActionCandidates({
      today: "2026-12-18",
      matches: [],
      listings: [],
      board: {},
      checklists: {},
      vault: {},
      profile: { ...personaA.profile, incomeBand: { self: null, combined: null }, assetBand: null },
      savedListingIds: [],
      analyzedListingIds: [],
      docDefs: [],
      radiusKm: 2,
      newProgramIds: [],
    });
    expect(candidates.some((c) => c.type === "profile_unknown")).toBe(true);
  });

  it("같은 유형이 3개를 모두 차지하지 않도록 고른다", () => {
    const picked = pickFallbackActions([
      { candidateId: "a", type: "new_listing", priority: 65, title: "a", reason: "", cta: "", deepLink: "", facts: {} },
      { candidateId: "b", type: "new_listing", priority: 64, title: "b", reason: "", cta: "", deepLink: "", facts: {} },
      { candidateId: "c", type: "new_listing", priority: 63, title: "c", reason: "", cta: "", deepLink: "", facts: {} },
      { candidateId: "d", type: "deadline", priority: 70, title: "d", reason: "", cta: "", deepLink: "", facts: {} },
    ]);
    expect(picked.length).toBe(3);
    expect(picked.filter((p) => p.type === "new_listing").length).toBeLessThanOrEqual(2);
  });
});

describe("AI 출력 가드", () => {
  it("단정 표현과 가운뎃점을 완화한다", () => {
    expect(soften("이 매물은 안전합니다")).not.toContain("안전합니다");
    expect(soften("전세·월세")).not.toContain("·");
    expect(softenDeep({ items: ["100% 가능"] }).items[0]).not.toContain("100%");
  });

  it("허용되지 않은 근거 ref는 제거한다", () => {
    const kept = filterEvidence([{ riskId: "R9", evidence: [{ ref: "조작된.ref" }] }], new Set(["extracted.deposit"]));
    expect(kept.length).toBe(0);
  });

  it("LLM 설명은 덧붙이되 규칙 점수와 근거는 유지한다", () => {
    const listing = listings.find((l) => l.id === personaA.sampleListingId)!;
    const rules = runRulesAnalysis({
      extracted: extractedFromListing(listing),
      rawText: listing.description,
      conditions: personaA.conditions,
      profile: personaA.profile,
      programs,
      stations,
      marketStats: null,
      today: "2026-12-18",
    });
    const merged = mergeListingAnalysis(
      rules,
      {
        oneLine: "예산 안의 매물이지만 선순위 확인이 필요합니다.",
        fit: { explanation: "예산 범위 안입니다." },
        loan: [],
        risks: [],
        questions: Array.from({ length: 5 }, (_, i) => ({ q: `질문 ${i}`, why: "이유" })),
        unknowns: ["등기부등본"],
      },
      rules.extracted,
    );
    expect(merged.mode).toBe("llm");
    expect(merged.fit.score).toBe(rules.fit.score);
    expect(merged.risks.length).toBe(rules.risks.length);
    expect(merged.questions.length).toBe(5);
  });
});

describe("지원사업 요약 템플릿", () => {
  it("자격 조항을 3줄 요약으로 만든다", () => {
    const match = matchProgram(programs[0]!, personaA.profile, {
      targetDeposit: 15000,
      targetMonthlyRent: null,
      targetPrice: null,
      dealType: "jeonse",
      today: "2026-12-18",
    });
    const brief = templateProgramBrief(match);
    expect(brief.summary3.length).toBe(3);
    expect(brief.evidence.length).toBeGreaterThan(0);
    expect(brief.whyFit.length).toBeGreaterThan(0);
  });
});
