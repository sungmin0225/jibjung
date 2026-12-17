import { haversineKm, m2ToPyeong } from "@/lib/geo/haversine";
import type { Conditions, Listing, Station } from "@/lib/types";

export const PRIORITY_OPTIONS = [
  { code: "station", label: "역에서 가까운 곳" },
  { code: "new_build", label: "2018년 이후 신축" },
  { code: "avoid_low_floor", label: "1층과 반지하 피하기" },
  { code: "low_fee", label: "관리비 낮은 곳" },
  { code: "immediate", label: "즉시 입주" },
] as const;

export function listingPrice(listing: Listing): number {
  if (listing.dealType === "sale") return listing.salePrice ?? 0;
  return listing.deposit;
}

export function isWithinBudget(listing: Listing, conditions: Conditions): boolean {
  if (listing.dealType === "sale") return (listing.salePrice ?? Number.MAX_SAFE_INTEGER) <= conditions.salePriceMax;
  if (listing.dealType === "monthly") {
    return listing.deposit <= conditions.depositMax && listing.monthlyRent <= conditions.monthlyRentMax;
  }
  return listing.deposit <= conditions.depositMax;
}

export function roomsPass(listing: Listing, conditions: Conditions): boolean {
  if (conditions.rooms === "any") return true;
  if (conditions.rooms === "3plus") return listing.rooms >= 3;
  return listing.rooms === Number(conditions.rooms);
}

export function minDistanceKm(listing: Listing, stations: Station[], anchors: string[]): number {
  const chosen = stations.filter((s) => anchors.includes(s.id));
  const pool = chosen.length > 0 ? chosen : stations;
  let best = Number.POSITIVE_INFINITY;
  for (const station of pool) {
    const d = haversineKm(listing.location, station);
    if (d < best) best = d;
  }
  return best;
}

export function passesHardFilters(
  listing: Listing,
  conditions: Conditions,
  stations: Station[],
): { pass: boolean; distanceKm: number } {
  const distanceKm = minDistanceKm(listing, stations, conditions.anchors);
  const moveInPass =
    !conditions.moveInBy ||
    listing.moveIn.type === "immediate" ||
    (listing.moveIn.date ? listing.moveIn.date <= conditions.moveInBy : true);

  const pass =
    listing.dealType === conditions.dealType &&
    isWithinBudget(listing, conditions) &&
    roomsPass(listing, conditions) &&
    (conditions.buildingTypes.length === 0 || conditions.buildingTypes.includes(listing.buildingType)) &&
    (conditions.areaMin === null || listing.areaM2 >= conditions.areaMin) &&
    (conditions.areaMax === null || listing.areaM2 <= conditions.areaMax) &&
    moveInPass &&
    distanceKm <= conditions.radiusKm;

  return { pass, distanceKm };
}

export function buildingTypeLabel(type: string): string {
  return { apt: "아파트", officetel: "오피스텔", villa: "연립다세대", house: "단독다가구" }[type] ?? type;
}

export function areaText(listing: Listing): string {
  return `${Math.round(listing.areaM2 * 10) / 10}㎡ (약 ${m2ToPyeong(listing.areaM2)}평)`;
}
