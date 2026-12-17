import { fmtDistance, fmtMoney } from "@/lib/format";
import { buildingTypeLabel, listingPrice } from "@/lib/rules/filter";
import type { Conditions, FitResult, Listing, MarketStat } from "@/lib/types";

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

export function fitScore(
  listing: Listing,
  conditions: Conditions,
  distanceKm: number,
  market?: MarketStat | null,
  options?: { distanceUnknown?: boolean },
): FitResult {
  const price = listingPrice(listing);
  const budget =
    listing.dealType === "sale"
      ? conditions.salePriceMax
      : listing.dealType === "monthly"
        ? conditions.depositMax
        : conditions.depositMax;

  const rawBudget = budget > 0 ? (budget - price) / budget : 0;
  // 예산에 딱 맞는 매물도 0.3 하한을 준다.
  const budgetScore = price <= budget ? Math.max(0.3, clamp01(rawBudget)) : 0;

  const distanceScore = options?.distanceUnknown
    ? 0.5
    : clamp01(1 - distanceKm / Math.max(0.5, conditions.radiusKm));

  let spaceScore = 0.5;
  if (conditions.rooms !== "any") {
    spaceScore += listing.rooms === Number(conditions.rooms) || (conditions.rooms === "3plus" && listing.rooms >= 3) ? 0.3 : 0;
  }
  if (conditions.areaMin !== null && conditions.areaMax !== null) {
    spaceScore += listing.areaM2 >= conditions.areaMin && listing.areaM2 <= conditions.areaMax ? 0.2 : 0;
  } else {
    spaceScore += 0.2;
  }
  spaceScore = clamp01(spaceScore);

  let moveInScore = 0.4;
  if (listing.moveIn.type === "immediate") moveInScore = 1;
  else if (conditions.moveInBy && listing.moveIn.date && listing.moveIn.date <= conditions.moveInBy) moveInScore = 0.8;
  else if (!conditions.moveInBy) moveInScore = 0.7;

  const priorityChecks = conditions.priorities.map((code) => {
    switch (code) {
      case "station":
        return listing.nearestStation.distanceM <= 500;
      case "new_build":
        return listing.builtYear >= 2018;
      case "avoid_low_floor":
        return listing.floor >= 3;
      case "low_fee":
        return listing.maintenanceFee <= listing.areaM2 * 0.32;
      case "immediate":
        return listing.moveIn.type === "immediate";
      default:
        return false;
    }
  });
  const priorityScore = priorityChecks.length > 0 ? priorityChecks.filter(Boolean).length / priorityChecks.length : 0.5;

  const tags = listing.scenarioTags;
  let penalty = 0;
  const chips: string[] = [];

  const saleRatio = listing.marketSalePriceRef && listing.deposit > 0 ? listing.deposit / listing.marketSalePriceRef : null;
  if (tags.includes("high_jeonse_ratio") || (saleRatio !== null && saleRatio >= 0.8)) {
    penalty += 15;
    chips.push("전세가율 확인 필요");
  }
  if (tags.includes("violation_building")) {
    penalty += 20;
    chips.push("위반건축물 표시 있음");
  }
  if (tags.includes("high_fee")) {
    penalty += 5;
    chips.push("관리비 높은 편");
  }

  const score = Math.round(
    Math.max(
      0,
      Math.min(
        100,
        40 * budgetScore + 25 * distanceScore + 15 * spaceScore + 10 * moveInScore + 10 * priorityScore - penalty,
      ),
    ),
  );

  if (budget > 0 && price <= budget) {
    chips.unshift(`예산 여유 ${Math.round(clamp01(rawBudget) * 100)}%`);
  }
  if (!options?.distanceUnknown) chips.push(`역까지 ${fmtDistance(listing.nearestStation.distanceM)}`);
  if (listing.builtYear >= 2018) chips.push("신축");
  if (listing.moveIn.type === "immediate") chips.push("즉시 입주");
  chips.push(`${buildingTypeLabel(listing.buildingType)} ${fmtMoney(price)}`);
  if (market && market.medianDeposit > 0 && listing.dealType === "jeonse") {
    const diff = Math.round(((listing.deposit - market.medianDeposit) / market.medianDeposit) * 100);
    chips.push(diff <= 0 ? `시세보다 ${Math.abs(diff)}% 낮음` : `시세보다 ${diff}% 높음`);
  }

  return {
    score,
    chips: chips.slice(0, 5),
    breakdown: {
      budget: Math.round(40 * budgetScore),
      distance: Math.round(25 * distanceScore),
      space: Math.round(15 * spaceScore),
      moveIn: Math.round(10 * moveInScore),
      priority: Math.round(10 * priorityScore),
      penalty,
    },
  };
}

export function fitGrade(score: number): "high" | "mid" | "low" {
  if (score >= 80) return "high";
  if (score >= 60) return "mid";
  return "low";
}
