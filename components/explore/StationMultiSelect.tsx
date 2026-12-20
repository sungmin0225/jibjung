"use client";

import { useAppStore } from "@/lib/store/useAppStore";
import { PRESET_STATIONS, stationById, stationLabel } from "@/lib/data/koreanStations";
import type { Station } from "@/lib/types";
import { StationSearch } from "@/components/explore/StationSearch";

/**
 * 기준역 여러 곳(최대 3곳) 선택용.
 * 빠른 선택 칩 + 검색해서 추가한 역 칩을 함께 보여 준다.
 */
export function StationMultiSelect({
  anchors,
  onChange,
  max = 3,
  searchTestId = "station-search",
  searchPlaceholder = "역 이름 검색해서 추가 (예: 교대)",
  hint,
}: {
  anchors: string[];
  onChange: (next: string[]) => void;
  max?: number;
  searchTestId?: string;
  searchPlaceholder?: string;
  hint?: string;
}) {
  const addRecentStation = useAppStore((s) => s.addRecentStation);
  const presetIds = new Set(PRESET_STATIONS.map((station) => station.id));
  const customStations = anchors
    .filter((id) => !presetIds.has(id))
    .map((id) => stationById(id))
    .filter((station): station is Station => Boolean(station));

  const toggle = (stationId: string) => {
    if (anchors.includes(stationId)) {
      onChange(anchors.filter((id) => id !== stationId));
    } else {
      onChange([...anchors, stationId].slice(0, max));
    }
  };

  const add = (station: Station) => {
    addRecentStation(station.id);
    if (anchors.includes(station.id)) return;
    if (anchors.length >= max) return;
    onChange([...anchors, station.id]);
  };

  return (
    <div>
      <StationSearch
        testId={searchTestId}
        placeholder={searchPlaceholder}
        selectedIds={anchors}
        onSelect={add}
      />
      {hint ? <p className="mt-1 text-[11px] text-slate-500">{hint}</p> : null}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {PRESET_STATIONS.map((station) => {
          const active = anchors.includes(station.id);
          return (
            <button
              key={station.id}
              type="button"
              data-testid={`station-chip-${station.id}`}
              aria-pressed={active}
              onClick={() => toggle(station.id)}
              title={stationLabel(station)}
              className={`btn btn-sm ${active ? "btn-selected" : "btn-secondary"}`}
            >
              {station.name}
            </button>
          );
        })}
        {customStations.map((station) => (
          <button
            key={station.id}
            type="button"
            data-testid={`station-chip-${station.id}`}
            aria-pressed
            onClick={() => toggle(station.id)}
            title="눌러서 빼기"
            className="btn btn-sm btn-selected"
          >
            {stationLabel(station)}
            <span aria-hidden className="ml-0.5 text-[11px] opacity-70">
              ×
            </span>
          </button>
        ))}
      </div>
      {anchors.length >= max ? (
        <p className="mt-1 text-[11px] text-amber-700">기준역은 최대 {max}곳까지 고를 수 있어요. 바꾸려면 칩을 눌러 빼세요.</p>
      ) : null}
    </div>
  );
}
