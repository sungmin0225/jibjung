import { fmtArea, fmtMoney, fmtMoneyShort } from "@/lib/format";
import { m2ToPyeong } from "@/lib/geo/haversine";
import { fitScore } from "@/lib/rules/score";
import { detectRisks, buildQuestions, CHECKLIST_TEMPLATE } from "@/lib/rules/risk";
import { estimateLoansForProfile, isMetroRegion, type LoanInput } from "@/lib/rules/loan";
import { matchProgram } from "@/lib/rules/eligibility";
import type {
  AnalysisResult,
  Conditions,
  ExtractedListing,
  Listing,
  LoanEstimate,
  Program,
  RiskFlag,
  Station,
} from "@/lib/types";

export function pseudoListing(
  extracted: ExtractedListing,
  conditions: Conditions,
  stations: Station[],
): Listing {
  const anchor = stations.find((s) => conditions.anchors.includes(s.id)) ?? stations[0];
  const distanceKm = Math.max(0.2, conditions.radiusKm * 0.5);
  const area = extracted.areaM2 ?? 33;
  const dealType = extracted.dealType ?? "jeonse";
  return {
    id: "analysis-target",
    isSample: true,
    dealType,
    buildingType: extracted.buildingType ?? "officetel",
    deposit: extracted.deposit ?? 0,
    monthlyRent: extracted.monthlyRent ?? 0,
    salePrice: dealType === "sale" ? extracted.salePrice ?? 0 : null,
    areaM2: area,
    rooms: area < 40 ? 1 : area < 66 ? 2 : 3,
    floor: 3,
    totalFloors: 10,
    builtYear: 2012,
    maintenanceFee: extracted.maintenanceFee ?? 0,
    moveIn: extracted.moveInDate ? { type: "date", date: extracted.moveInDate } : { type: "immediate" },
    location: {
      lat: anchor?.lat ?? 37.5088,
      lng: anchor?.lng ?? 126.8912,
      dongName: extracted.address ?? "기준 동네",
      jitterM: Math.round(distanceKm * 1000),
    },
    anchorStationId: anchor?.id ?? "st-sindorim",
    nearestStation: { name: anchor?.name ?? "기준역", distanceM: Math.round(distanceKm * 1000) },
    derivedFrom: { tradeStatId: "analysis", method: "range_sample" },
    publishedOffsetDays: 0,
    scenarioTags: [],
    description: "",
    specialTerms: extracted.specialTerms,
    marketSalePriceRef: extracted.userKnown.marketSalePrice ?? null,
  };
}

function fitExplanation(score: number, chips: string[]): string {
  if (score >= 80) return `내 조건에 잘 맞습니다. ${chips.slice(0, 3).join(", ")} 기준으로 확인해 보세요.`;
  if (score >= 60) return `조건에 대체로 맞지만 일부 항목은 확인이 필요합니다. ${chips.slice(0, 2).join(", ")}`;
  return `예산 여유가 크지 않고 거리 정보가 없어 보수적으로 계산했습니다. ${chips.slice(0, 2).join(", ")} 항목을 확인해 보세요.`;
}

export function runRulesAnalysis(input: {
  extracted: ExtractedListing;
  rawText: string;
  conditions: Conditions;
  profile: Parameters<typeof estimateLoansForProfile>[1];
  programs: Program[];
  stations: Station[];
  marketStats: { medianDeposit: number; asOf: string; sampleCount: number } | null;
  today: string;
}): AnalysisResult {
  const { extracted, conditions, profile, programs, stations, marketStats, rawText, today } = input;
  const listing = pseudoListing(extracted, conditions, stations);
  const fit = fitScore(listing, conditions, (listing.nearestStation.distanceM || 0) / 1000, null, { distanceUnknown: true });

  const risks: RiskFlag[] = detectRisks({
    extracted,
    rawText,
    marketStats,
    moveInBy: conditions.moveInBy,
  });

  const loanInput: LoanInput = {
    deposit: extracted.deposit,
    salePrice: extracted.salePrice,
    isMetro: isMetroRegion(profile.residenceRegion),
    seniorDebt: extracted.userKnown.seniorDebt ?? 0,
    existingDeposit: 0,
    today,
  };
  const checkCtx = {
    targetDeposit: extracted.deposit,
    targetMonthlyRent: extracted.monthlyRent,
    targetPrice: extracted.salePrice,
    dealType: extracted.dealType ?? conditions.dealType,
    today,
  };
  const eligiblePrograms = programs.filter((p) => matchProgram(p, profile, checkCtx).verdict !== "ineligible");
  const loans: LoanEstimate[] = estimateLoansForProfile(eligiblePrograms, profile, loanInput).slice(0, 3);

  const highest = risks.find((r) => r.level === "high");
  const priceLabel =
    listing.dealType === "sale" ? fmtMoney(listing.salePrice ?? 0) : fmtMoney(listing.deposit);
  const oneLine = highest
    ? `${priceLabel} 조건은 예산 범위에 들어오지만 ${highest.title.replace(/습니다$/, "")} 항목을 먼저 확인해야 합니다.`
    : risks.length > 0
      ? `${priceLabel} 조건은 예산 범위에 들어오고, ${risks[0]?.title ?? "일부 항목"}만 확인하면 됩니다.`
      : `${priceLabel} 조건은 예산과 입주 시기 모두 무난합니다. 다만 계약 전 서류 확인은 필요합니다.`;

  const unknowns: string[] = [];
  if (extracted.deposit === null && listing.dealType !== "sale") unknowns.push("보증금");
  if (extracted.areaM2 === null) unknowns.push("전용면적");
  if (extracted.userKnown.marketSalePrice === undefined) unknowns.push("매매 시세");
  if (extracted.userKnown.seniorDebt === undefined) unknowns.push("선순위 채권(채권최고액)");
  if (!extracted.floor) unknowns.push("층");
  if (!extracted.moveInDate) unknowns.push("정확한 입주 가능일");
  if (extracted.userKnown.violationBuilding === undefined) unknowns.push("위반건축물 여부");

  const evidence = risks.flatMap((risk) =>
    risk.evidence.map((e) => ({ ref: e.ref, quote: e.quote, label: risk.title })),
  );
  if (extracted.deposit !== null) {
    evidence.push({ ref: "extracted.deposit", quote: `보증금 ${extracted.deposit}만 원`, label: "입력한 보증금" });
  }
  if (extracted.areaM2 !== null) {
    evidence.push({
      ref: "extracted.areaM2",
      quote: `${fmtArea(extracted.areaM2)} (${m2ToPyeong(extracted.areaM2)}평)`,
      label: "입력한 면적",
    });
  }

  return {
    oneLine,
    mode: "rules",
    fit: { score: fit.score, chips: fit.chips, explanation: fitExplanation(fit.score, fit.chips) },
    loan: loans,
    loanExplanations: loans.map((l) => ({
      productId: l.productId,
      explanation: `${l.title} 기준으로 예상 한도는 ${fmtMoney(l.estMin)}에서 ${fmtMoney(l.estMax)}이고, 필요 자기자금은 ${fmtMoney(
        l.ownFundsMin,
      )}에서 ${fmtMoney(l.ownFundsMax)}입니다.`,
      caveat: l.caveat,
    })),
    risks,
    checklist: CHECKLIST_TEMPLATE,
    questions: buildQuestions(risks),
    unknowns,
    evidence,
    extracted,
  };
}

export function extractedFromListing(listing: Listing): ExtractedListing {
  return {
    dealType: listing.dealType,
    deposit: listing.deposit || null,
    monthlyRent: listing.monthlyRent || null,
    salePrice: listing.salePrice,
    areaM2: listing.areaM2,
    floor: `${listing.floor}/${listing.totalFloors}`,
    buildingType: listing.buildingType,
    maintenanceFee: listing.maintenanceFee,
    moveInDate: listing.moveIn.type === "date" ? listing.moveIn.date ?? null : null,
    address: listing.location.dongName,
    specialTerms: listing.specialTerms,
    userKnown: {
      marketSalePrice: listing.marketSalePriceRef ?? undefined,
    },
  };
}

export function listingToRawText(listing: Listing): string {
  const priceLine =
    listing.dealType === "sale"
      ? `매매가 ${fmtMoneyShort(listing.salePrice ?? 0)}만 원`
      : listing.dealType === "monthly"
        ? `보증금 ${fmtMoneyShort(listing.deposit)}만 원 / 월세 ${listing.monthlyRent}만 원`
        : `전세 보증금 ${fmtMoneyShort(listing.deposit)}만 원`;
  return [
    `${listing.location.dongName} ${listing.nearestStation.name} 인근`,
    priceLine,
    `전용면적 ${Math.round(listing.areaM2 * 10) / 10}㎡, ${listing.floor}층 / ${listing.totalFloors}층, ${listing.builtYear}년 사용승인`,
    `관리비 ${listing.maintenanceFee}만 원`,
    listing.moveIn.type === "immediate" ? "즉시 입주 가능" : `입주 가능일 ${listing.moveIn.date}`,
    listing.description,
    listing.specialTerms.length > 0 ? `특약: ${listing.specialTerms.join(" / ")}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}
