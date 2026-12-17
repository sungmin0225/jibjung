"use client";

import { useEffect, useRef } from "react";
import type { Station } from "@/lib/types";

/**
 * 중심 위치 칩 + 기준역 선택 패널.
 * 칩을 누르면 바로 열리고, 역을 고르면 그 역이 단일 중심이 된다.
 */
export function StationPicker({
  stations,
  anchors,
  radiusKm,
  open,
  picking,
  onOpenChange,
  onChange,
  onStartPick,
}: {
  stations: Station[];
  anchors: string[];
  radiusKm: number;
  open: boolean;
  picking: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (stationId: string) => void;
  onStartPick: () => void;
}) {
  const wrapper = useRef<HTMLDivElement>(null);
  const activeStations = anchors
    .map((id) => stations.find((station) => station.id === id))
    .filter((station): station is Station => Boolean(station));
  const label =
    activeStations.length === 0
      ? "기준역 없음"
      : activeStations.length === 1
        ? activeStations[0]!.name
        : `${activeStations[0]!.name} 외 ${activeStations.length - 1}곳`;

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
        <span className="max-w-[160px] truncate">{label}</span>
        <span className="text-[10px] font-semibold text-amber-700">중심 변경</span>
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
          className="fixed inset-x-3 bottom-20 z-50 max-h-[70dvh] overflow-y-auto rounded-2xl border border-line bg-white p-2 shadow-2xl sm:absolute sm:inset-x-auto sm:bottom-auto sm:left-0 sm:top-full sm:z-40 sm:mt-1.5 sm:max-h-none sm:w-[280px] sm:overflow-visible sm:shadow-xl"
        >
          <div className="flex items-baseline justify-between px-1.5 pb-1.5">
            <p className="text-[12px] font-bold text-navy-900">중심 위치</p>
            <p className="text-[10px] text-slate-500">반경 {radiusKm}km 기준</p>
          </div>
          <ul className="space-y-1">
            {stations.map((station) => {
              const active = anchors.includes(station.id);
              return (
                <li key={station.id}>
                  <button
                    type="button"
                    data-testid={`station-option-${station.id}`}
                    aria-pressed={active}
                    onClick={() => onChange(station.id)}
                    className={`flex w-full items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition ${
                      active
                        ? "border-amber-400 bg-amber-50"
                        : "border-transparent hover:border-line hover:bg-[#f7f8fa]"
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        active ? "border-amber-600 bg-amber-500" : "border-slate-300 bg-white"
                      }`}
                      aria-hidden
                    >
                      {active ? <span className="h-1.5 w-1.5 rounded-full bg-navy-900" /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-[13px] ${active ? "font-bold text-navy-900" : "font-semibold text-navy-800"}`}>
                        {station.name}
                      </span>
                      <span className="block truncate text-[10px] text-slate-500">{station.lines}</span>
                    </span>
                    {active ? <span className="badge badge-brand">중심</span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-1.5 border-t border-line pt-1.5">
            <button type="button" onClick={onStartPick} className="btn btn-secondary btn-sm w-full">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z" strokeLinejoin="round" />
                <path d="M9 4v14M15 6v14" />
              </svg>
              지도에서 중심 고르기
            </button>
            <p className="mt-1 px-1 text-[10px] leading-relaxed text-slate-500">
              역을 고르면 지도, 매물 목록, 시세 카드가 그 역 기준으로 바로 바뀝니다.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
