"use client";

import { useEffect, useRef } from "react";
import type { Station } from "@/lib/types";
import { PRESET_STATIONS, stationById, stationLabel } from "@/lib/data/koreanStations";
import { StationSearch } from "@/components/explore/StationSearch";

/**
 * 중심 위치 칩 + 기준역 검색 패널.
 * 칩을 누르면 바로 열리고, 검색해서 고르거나 빠른 선택 칩을 누르면 그 역이 중심이 된다.
 */
export function StationPicker({
  stations,
  anchors,
  recentIds = [],
  radiusKm,
  open,
  picking,
  onOpenChange,
  onChange,
  onStartPick,
}: {
  stations: Station[];
  anchors: string[];
  recentIds?: string[];
  radiusKm: number;
  open: boolean;
  picking: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (stationId: string) => void;
  onStartPick: () => void;
}) {
  const wrapper = useRef<HTMLDivElement>(null);
  const activeStations = anchors
    .map((id) => stations.find((station) => station.id === id) ?? stationById(id))
    .filter((station): station is Station => Boolean(station));
  const label =
    activeStations.length === 0
      ? "기준역 없음"
      : activeStations.length === 1
        ? stationLabel(activeStations[0]!)
        : `${stationLabel(activeStations[0]!)} 외 ${activeStations.length - 1}곳`;

  const presetIds = new Set(PRESET_STATIONS.map((station) => station.id));
  const extraStations: Station[] = [];
  const seen = new Set<string>(presetIds);
  for (const id of [...anchors, ...recentIds]) {
    if (seen.has(id)) continue;
    const station = stations.find((item) => item.id === id) ?? stationById(id);
    if (!station) continue;
    seen.add(id);
    extraStations.push(station);
  }

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) onOpenChange(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onOpenChange(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onOpenChange]);

  return (
    <div ref={wrapper} className="relative">
      <button
        type="button"
        data-testid="center-station"
        aria-expanded={open}
        aria-controls="station-picker-panel"
        aria-label={`중심 위치 ${label}, 눌러서 기준역 바꾸기`}
        onClick={() => onOpenChange(!open)}
        className={`chip-button ${picking ? "border-amber-500 bg-amber-100" : ""}`}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" strokeLinejoin="round" />
          <circle cx="12" cy="10" r="2.4" />
        </svg>
        <span className="max-w-[150px] truncate sm:max-w-[210px]">{label}</span>
        <span className="shrink-0 text-[10px] font-semibold text-amber-700">중심 변경</span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          aria-hidden
          className={`text-amber-700 transition-transform ${open ? "rotate-180" : ""}`}
        >
          <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open ? (
        <div
          id="station-picker-panel"
          data-testid="station-picker-panel"
          role="dialog"
          aria-label="중심 위치 선택"
          className="fixed inset-x-3 bottom-20 z-50 max-h-[70dvh] overflow-y-auto rounded-2xl border border-line bg-white p-3 shadow-2xl sm:absolute sm:inset-x-auto sm:bottom-auto sm:left-0 sm:top-full sm:z-40 sm:mt-1.5 sm:max-h-none sm:w-[340px] sm:overflow-visible sm:shadow-xl"
        >
          <div className="flex items-baseline justify-between pb-1.5">
            <p className="text-[12px] font-bold text-navy-900">기준역 검색</p>
            <p className="text-[10px] text-slate-500">반경 {radiusKm}km 기준</p>
          </div>

          <StationSearch
            testId="station-picker-search"
            placeholder="역 이름 검색 (예: 교대)"
            selectedIds={anchors}
            onSelect={(station) => onChange(station.id)}
            autoFocus
          />

          <div className="mt-2.5 border-t border-line pt-2">
            <p className="px-0.5 text-[10px] font-semibold text-slate-500">빠른 선택</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {PRESET_STATIONS.map((station) => {
                const active = anchors.includes(station.id);
                return (
                  <button
                    key={station.id}
                    type="button"
                    data-testid={`station-option-${station.id}`}
                    aria-pressed={active}
                    title={stationLabel(station)}
                    onClick={() => onChange(station.id)}
                    className={`btn btn-sm ${active ? "btn-selected" : "btn-secondary"}`}
                  >
                    {station.name}
                  </button>
                );
              })}
            </div>
          </div>

          {extraStations.length > 0 ? (
            <div className="mt-2 border-t border-line pt-2">
              <p className="px-0.5 text-[10px] font-semibold text-slate-500">내 기준역 · 최근 검색</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {extraStations.map((station) => {
                  const active = anchors.includes(station.id);
                  return (
                    <button
                      key={station.id}
                      type="button"
                      data-testid={`station-option-${station.id}`}
                      aria-pressed={active}
                      onClick={() => onChange(station.id)}
                      className={`btn btn-sm ${active ? "btn-selected" : "btn-secondary"}`}
                    >
                      {stationLabel(station)}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="mt-2.5 border-t border-line pt-2">
            <button type="button" onClick={onStartPick} className="btn btn-secondary btn-sm w-full">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z" strokeLinejoin="round" />
                <path d="M9 4v14M15 6v14" />
              </svg>
              지도에서 고르기
            </button>
            <p className="mt-1 px-1 text-[10px] leading-relaxed text-slate-500">
              역을 고르면 지도, 매물, 시세가 바로 바뀝니다.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
