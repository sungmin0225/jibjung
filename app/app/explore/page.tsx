"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { MapPanel } from "@/components/map/MapPanel";
import { ListingCard } from "@/components/listing/ListingCard";
import { StationPicker } from "@/components/explore/StationPicker";
import { StationMultiSelect } from "@/components/explore/StationMultiSelect";
import { PRESET_STATION_IDS, stationLabel } from "@/lib/data/koreanStations";
import { FreshnessBadge } from "@/components/common/Badges";
import { useDerived } from "@/lib/hooks/useDerived";
import { useAppStore } from "@/lib/store/useAppStore";
import { BUILDING_LABELS, fmtMoney, fmtMoneyShort } from "@/lib/format";
import { passesHardFilters } from "@/lib/rules/filter";
import { PRIORITY_OPTIONS } from "@/lib/rules/filter";
import type { DealType } from "@/lib/types";

type SortKey = "fit" | "price" | "distance" | "new";

export default function ExplorePage() {
  const { derived, loading } = useDerived();
  const conditions = useAppStore((s) => s.conditions);
  const setConditions = useAppStore((s) => s.setConditions);
  const savedListings = useAppStore((s) => s.savedListings);
  const toggleSavedListing = useAppStore((s) => s.toggleSavedListing);
  const recentStations = useAppStore((s) => s.recentStations ?? []);
  const addRecentStation = useAppStore((s) => s.addRecentStation);
  const [sort, setSort] = useState<SortKey>("fit");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickMode, setPickMode] = useState(false);

  const listings = useMemo(() => {
    if (!derived) return [];
    const items = [...derived.filtered];
    if (sort === "price") {
      items.sort(
        (a, b) =>
          (a.listing.dealType === "sale" ? a.listing.salePrice ?? 0 : a.listing.deposit) -
          (b.listing.dealType === "sale" ? b.listing.salePrice ?? 0 : b.listing.deposit),
      );
    } else if (sort === "distance") {
      items.sort((a, b) => a.distanceM - b.distanceM);
    } else if (sort === "new") {
      items.sort((a, b) => a.listing.publishedOffsetDays - b.listing.publishedOffsetDays);
    } else {
      items.sort((a, b) => b.fit.score - a.fit.score);
    }
    return items;
  }, [derived, sort]);

  const widenCount = useMemo(() => {
    if (!derived || derived.filtered.length > 0) return 0;
    const wider = { ...conditions, radiusKm: Math.min(5, conditions.radiusKm + 0.5) };
    return derived.data.listings.filter((l) => passesHardFilters(l, wider, derived.data.stations).pass).length;
  }, [derived, conditions]);

  const marketRows = useMemo(() => {
    if (!derived) return [];
    const byType = new Map<string, { buildingType: string; value: number; asOf: string; count: number }>();
    for (const stat of derived.marketStats) {
      const existing = byType.get(stat.buildingType);
      const value = stat.dealType === "sale" ? stat.medianDeposit : stat.medianDeposit;
      if (!existing || stat.sampleCount > existing.count) {
        byType.set(stat.buildingType, {
          buildingType: stat.buildingType,
          value,
          asOf: stat.asOf,
          count: stat.sampleCount,
        });
      }
    }
    return [...byType.values()].sort((a, b) => b.count - a.count);
  }, [derived]);

  if (loading || !derived) {
    return <div className="p-6 text-sm text-slate-500">매물 계산 중입니다.</div>;
  }

  const centerStations = derived.data.stations.filter((s) => conditions.anchors.includes(s.id));
  const centerName = centerStations.length === 0 ? "기준역" : centerStations.length === 1 ? stationLabel(centerStations[0]!) : `${stationLabel(centerStations[0]!)} 외 ${centerStations.length - 1}곳`;
  const hasDemoAnchor = conditions.anchors.some((id) => (PRESET_STATION_IDS as readonly string[]).includes(id));

  const changeCenter = (stationId: string) => {
    setConditions({ anchors: [stationId] });
    addRecentStation(stationId);
    setSelectedId(null);
    setPickerOpen(false);
    setPickMode(false);
  };

  return (
    <div className="px-4 py-4 lg:px-0">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h1 className="text-lg font-extrabold text-navy-900">반경 탐색</h1>
        <FreshnessBadge asOf={derived.data.meta.listingsAsOf} label="샘플 매물" />
        <span className="badge badge-neutral">데모 샘플, 실제 매물 아님</span>
      </div>

      <div className="card p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1">
            {(["jeonse", "monthly", "sale"] as DealType[]).map((deal) => (
              <button
                key={deal}
                type="button"
                aria-pressed={conditions.dealType === deal}
                onClick={() => setConditions({ dealType: deal })}
                className={`btn btn-sm ${conditions.dealType === deal ? "btn-selected" : "btn-secondary"}`}
              >
                {{ jeonse: "전세", monthly: "월세", sale: "매매" }[deal]}
              </button>
            ))}
          </div>
          <StationPicker
            stations={derived.data.stations}
            anchors={conditions.anchors}
            recentIds={recentStations}
            radiusKm={conditions.radiusKm}
            open={pickerOpen}
            picking={pickMode}
            onOpenChange={(next) => {
              setPickerOpen(next);
              if (next) setPickMode(false);
            }}
            onChange={changeCenter}
            onStartPick={() => {
              setPickerOpen(false);
              setPickMode(true);
            }}
          />
          <span className="chip">반경 {conditions.radiusKm}km</span>
          <span className="chip">
            {conditions.dealType === "sale"
              ? fmtMoney(conditions.salePriceMax)
              : conditions.dealType === "monthly"
                ? `보증금 ${fmtMoneyShort(conditions.depositMax)} / 월세 ${conditions.monthlyRentMax}만`
                : fmtMoney(conditions.depositMax)}
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowFilters((v) => !v)}>
            {showFilters ? "필터 접기" : "필터 더보기"}
          </button>
          <Link href="/app/me" className="btn btn-ghost btn-sm">
            조건 수정
          </Link>
        </div>

        <div className="mt-3">
          <label className="field-label" htmlFor="explore-radius">
            반경 {conditions.radiusKm}km
          </label>
          <input
            id="explore-radius"
            type="range"
            min={0.5}
            max={5}
            step={0.5}
            value={conditions.radiusKm}
            onChange={(e) => setConditions({ radiusKm: Number(e.target.value) })}
            className="w-full accent-amber-500"
            aria-valuetext={`반경 ${conditions.radiusKm}킬로미터`}
          />
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>0.5km</span>
            <span>1km</span>
            <span>2km</span>
            <span>3km</span>
            <span>5km</span>
          </div>
        </div>

        {showFilters ? (
          <div className="mt-3 grid gap-3 border-t border-line pt-3 sm:grid-cols-2">
            <div>
              <span className="field-label">기준역 (최대 3곳, 중심은 1곳)</span>
              <StationMultiSelect
                anchors={conditions.anchors}
                onChange={(next) => setConditions({ anchors: next })}
                searchTestId="explore-station-search"
              />
            </div>
            <div>
              <span className="field-label">방 수</span>
              <div className="flex gap-1.5">
                {[
                  { code: "any", label: "무관" },
                  { code: "1", label: "1" },
                  { code: "2", label: "2" },
                  { code: "3plus", label: "3+" },
                ].map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    aria-pressed={conditions.rooms === item.code}
                    onClick={() => setConditions({ rooms: item.code as typeof conditions.rooms })}
                    className={`btn btn-sm ${conditions.rooms === item.code ? "btn-selected" : "btn-secondary"}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="field-label">우선순위</span>
              <div className="flex flex-wrap gap-1.5">
                {PRIORITY_OPTIONS.map((option) => {
                  const active = conditions.priorities.includes(option.code);
                  return (
                    <button
                      key={option.code}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setConditions({
                          priorities: active
                            ? conditions.priorities.filter((p) => p !== option.code)
                            : [...conditions.priorities, option.code],
                        })
                      }
                      className={`btn btn-sm ${active ? "btn-selected" : "btn-secondary"}`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <span className="field-label">건물 유형 (모두 해제하면 전체)</span>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(BUILDING_LABELS).map(([code, label]) => {
                  const active = conditions.buildingTypes.includes(code as never);
                  return (
                    <button
                      key={code}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setConditions({
                          buildingTypes: active
                            ? conditions.buildingTypes.filter((t) => t !== code)
                            : [...conditions.buildingTypes, code as never],
                        })
                      }
                      className={`btn btn-sm ${active ? "btn-selected" : "btn-secondary"}`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="order-2 min-w-0 lg:order-1">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-[13px] text-slate-600">
              <strong className="text-navy-800" data-testid="listing-count">{listings.length}건</strong>
              {derived.newListings.length > 0 ? (
                <span className="ml-2 badge badge-info">새 매물 {derived.newListings.length}건</span>
              ) : null}
            </p>
            <label className="flex items-center gap-1 text-[12px] text-slate-600">
              정렬
              <select
                className="min-h-10 rounded-lg border border-line bg-white px-2.5 py-2 text-[12px]"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
              >
                <option value="fit">적합도</option>
                <option value="price">가격</option>
                <option value="distance">거리</option>
                <option value="new">신규</option>
              </select>
            </label>
          </div>

          {listings.length === 0 ? (
            <div className="card card-pad text-center">
              <p className="text-sm font-semibold text-navy-800">반경 {conditions.radiusKm}km 안에 조건에 맞는 매물이 없습니다.</p>
              {widenCount > 0 ? (
                <>
                  <p className="mt-1 text-[12px] text-slate-600">0.5km 넓히면 {widenCount}건이 보입니다.</p>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm mt-3"
                    onClick={() => setConditions({ radiusKm: Math.min(5, conditions.radiusKm + 0.5) })}
                  >
                    반경 0.5km 넓히기
                  </button>
                </>
              ) : (
                <p className="mt-1 text-[12px] text-slate-600">
                  {hasDemoAnchor
                    ? "예산을 올리거나 건물 유형을 전체로 바꿔 보세요."
                    : "선택한 기준역 주변에는 데모 샘플 매물이 없습니다. 샘플 매물은 신도림, 영등포구청, 당산, 사당, 홍대입구 주변에만 있어요."}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {listings.map((item) => (
                <div key={item.listing.id} id={`listing-${item.listing.id}`}>
                  <ListingCard
                    item={item}
                    saved={savedListings.includes(item.listing.id)}
                    onToggleSave={toggleSavedListing}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="order-1 lg:order-2">
          <div className="h-[42vh] min-h-[260px] lg:sticky lg:top-16 lg:h-[calc(100dvh-120px)]">
            <MapPanel
              stations={centerStations}
              allStations={derived.data.stations}
              radiusKm={conditions.radiusKm}
              listings={listings}
              selectedId={selectedId}
              pickMode={pickMode}
              onPickStation={changeCenter}
              onCancelPick={() => setPickMode(false)}
              onSelect={(id) => {
                setSelectedId(id);
                document.getElementById(`listing-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
              }}
            />
          </div>
          <div className="mt-3 card p-3">
            <p className="text-[12px] font-bold text-navy-900">{centerName} 반경 {conditions.radiusKm}km 참고 시세</p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              실거래 통계 {derived.data.meta.tradesAsOf} 기준. 개별 매물 가격 아님. 중심역을 바꾸면 바로 갱신됩니다.
            </p>
            <ul className="mt-2 space-y-1 text-[12px]">
              {marketRows.map((row) => (
                <li key={row.buildingType} className="flex justify-between">
                  <span className="text-slate-600">{BUILDING_LABELS[row.buildingType]}</span>
                  <span className="font-semibold text-navy-800">중위 {fmtMoneyShort(row.value)}</span>
                </li>
              ))}
              {marketRows.length === 0 ? (
                <li className="text-slate-500">
                  {hasDemoAnchor ? "표시할 통계가 없습니다." : "이 기준역은 데모 시세 통계가 없습니다. 샘플 통계는 신도림, 영등포구청, 당산, 사당, 홍대입구에만 있어요."}
                </li>
              ) : null}
            </ul>
          </div>
        </div>
      </div>

      <p className="mt-4 text-[11px] text-slate-400">
        지도 © OpenStreetMap contributors. 매물 위치는 법정동 안 가상 좌표입니다.
      </p>
    </div>
  );
}
