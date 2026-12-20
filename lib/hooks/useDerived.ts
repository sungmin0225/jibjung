"use client";

import { useMemo } from "react";
import { useAppData, type AppData } from "@/lib/hooks/useAppData";
import { todayISO } from "@/lib/demo/clock";
import { fmtMoney } from "@/lib/format";
import { passesHardFilters } from "@/lib/rules/filter";
import { fitScore } from "@/lib/rules/score";
import { matchProgram, sortMatches, type CheckContext } from "@/lib/rules/eligibility";
import { estimateLoansForProfile, isMetroRegion } from "@/lib/rules/loan";
import { useAppStore } from "@/lib/store/useAppStore";
import type { FilteredListing, LoanEstimate, MarketStat, ProgramMatch } from "@/lib/types";

export type Derived = {
  data: AppData;
  today: string;
  ctx: CheckContext;
  filtered: FilteredListing[];
  allScored: FilteredListing[];
  matches: ProgramMatch[];
  estimates: LoanEstimate[];
  newListings: FilteredListing[];
  marketStats: MarketStat[];
};

export function useDerived(): { derived: Derived | null; loading: boolean; error: string | null } {
  const { data, error } = useAppData();
  const conditions = useAppStore((s) => s.conditions);
  const profile = useAppStore((s) => s.profile);

  const derived = useMemo<Derived | null>(() => {
    if (!data) return null;
    const today = todayISO();
    const ctx: CheckContext = {
      targetDeposit: conditions.dealType === "sale" ? null : conditions.depositMax,
      targetMonthlyRent: conditions.dealType === "monthly" ? conditions.monthlyRentMax : null,
      targetPrice: conditions.dealType === "sale" ? conditions.salePriceMax : null,
      dealType: conditions.dealType,
      today,
    };

    const scored: FilteredListing[] = [];
    for (const listing of data.listings) {
      const { pass, distanceKm } = passesHardFilters(listing, conditions, data.stations);
      if (!pass) continue;
      const market = data.stats.find(
        (s) => s.stationId === listing.anchorStationId && s.buildingType === listing.buildingType && s.dealType === listing.dealType,
      );
      const fit = fitScore(listing, conditions, distanceKm, market ?? null);
      scored.push({
        listing,
        distanceM: Math.round(distanceKm * 1000),
        fit,
        isNew: listing.publishedOffsetDays <= 2,
      });
    }
    scored.sort((a, b) => b.fit.score - a.fit.score);

    const matches = sortMatches(data.programs.map((p) => matchProgram(p, profile, ctx)));
    const marketStats = data.stats.filter((s) => conditions.anchors.includes(s.stationId) && s.dealType === conditions.dealType);
    const estimates = estimateLoansForProfile(data.programs, profile, {
      deposit: conditions.dealType === "sale" ? null : conditions.depositMax,
      salePrice: conditions.dealType === "sale" ? conditions.salePriceMax : null,
      isMetro: isMetroRegion(profile.residenceRegion),
      seniorDebt: 0,
      existingDeposit: 0,
      today,
    });

    return {
      data,
      today,
      ctx,
      filtered: scored,
      allScored: scored,
      matches,
      estimates,
      newListings: scored.filter((l) => l.isNew),
      marketStats,
    };
  }, [data, conditions, profile]);

  return { derived, loading: !data && !error, error };
}

export function conditionsSummary(conditions: {
  anchors: string[];
  radiusKm: number;
  dealType: string;
  depositMax: number;
  monthlyRentMax: number;
  salePriceMax: number;
}, stations: Array<{ id: string; name: string; label?: string }>): string {
  const names =
    conditions.anchors.length === 0
      ? "기준역 없음"
      : conditions.anchors
          .map((id) => {
            const station = stations.find((s) => s.id === id);
            if (!station) return id;
            return station.label ?? station.name;
          })
          .join(", ");
  const deal = { jeonse: "전세", monthly: "월세", sale: "매매" }[conditions.dealType] ?? conditions.dealType;
  const budget =
    conditions.dealType === "sale"
      ? conditions.salePriceMax > 0
        ? `매매 ${fmtMoney(conditions.salePriceMax)} 이하`
        : "예산 미입력"
      : conditions.dealType === "monthly"
        ? conditions.depositMax > 0 || conditions.monthlyRentMax > 0
          ? `보증금 ${fmtMoney(conditions.depositMax)}, 월세 ${conditions.monthlyRentMax}만 원 이하`
          : "예산 미입력"
        : conditions.depositMax > 0
          ? `보증금 ${fmtMoney(conditions.depositMax)} 이하`
          : "예산 미입력";
  return `${names} 반경 ${conditions.radiusKm}km, ${deal} ${budget}`;
}
