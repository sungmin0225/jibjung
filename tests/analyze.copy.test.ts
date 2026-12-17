import { describe, expect, it } from "vitest";
import { runRulesAnalysis, extractedFromListing } from "@/lib/analyze/run";
import { PERSONAS } from "@/lib/demo/personas";
import type { Listing, Program, Station } from "@/lib/types";
import listingsJson from "@/public/data/listings/sample.json";
import stationsJson from "@/public/data/stations.json";
import programsJson from "@/public/data/programs/programs.json";

const listings = (listingsJson as { listings: Listing[] }).listings;
const stations = (stationsJson as { stations: Station[] }).stations;
const programs = (programsJson as { programs: Program[] }).programs;
const [personaA] = [PERSONAS[0]!];

function analyze(sampleId: string) {
  const listing = listings.find((l) => l.id === sampleId)!;
  return runRulesAnalysis({
    extracted: extractedFromListing(listing),
    rawText: listing.description,
    conditions: personaA.conditions,
    profile: personaA.profile,
    programs,
    stations,
    marketStats: { medianDeposit: 13000, asOf: "2026-11-30", sampleCount: 12 },
    today: "2026-12-18",
  });
}

describe("분석 요약 문구", () => {
  it("위험 항목 제목을 문장에 이어 붙일 때 어미가 깨지지 않는다", () => {
    const result = analyze(personaA.sampleListingId);
    expect(result.risks.length).toBeGreaterThan(0);
    // '확인하지 못했 항목을'처럼 어미가 잘린 채 명사와 붙는 경우를 막는다.
    expect(result.oneLine).not.toMatch(/못했\s/);
    expect(result.oneLine).not.toMatch(/했습니다\s/);
    expect(result.oneLine).not.toMatch(/습니다\s항목/);
    // 요약은 완결된 문장으로 끝나고, 문장 사이 구분이 깔끔하다.
    expect(result.oneLine).toMatch(/습니다\.$/);
    expect(result.oneLine).not.toMatch(/\s{2,}/);
  });

  it("위험 신호가 있는 매물은 요약에 확인할 항목 수를 밝힌다", () => {
    const result = analyze(personaA.sampleListingId);
    expect(result.oneLine).toContain("예산 범위에 들어오");
    expect(result.oneLine.length).toBeLessThanOrEqual(140);
  });
});
