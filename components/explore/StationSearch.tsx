"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { searchStations, stationLabel } from "@/lib/data/koreanStations";
import type { Station } from "@/lib/types";

/**
 * 역 이름 검색 입력과 즉시 뜨는 결과 목록.
 * "교대"처럼 여러 도시에 같은 이름이 있으면 라벨로 구분해 모두 보여 준다.
 */
export function StationSearch({
  onSelect,
  selectedIds = [],
  placeholder = "역 이름 검색 (예: 교대)",
  inputId,
  autoFocus = false,
  maxResults = 15,
  testId = "station-search",
}: {
  onSelect: (station: Station) => void;
  selectedIds?: string[];
  placeholder?: string;
  inputId?: string;
  autoFocus?: boolean;
  maxResults?: number;
  testId?: string;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const wrapper = useRef<HTMLDivElement>(null);
  const listId = `${inputId ?? testId}-listbox`;

  const results = useMemo(() => searchStations(query, maxResults), [query, maxResults]);
  const trimmed = query.trim();

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const choose = (station: Station) => {
    onSelect(station);
    setQuery("");
    setOpen(false);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => Math.min(results.length - 1, index + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(0, index - 1));
    } else if (event.key === "Enter") {
      if (open && results[activeIndex]) {
        event.preventDefault();
        choose(results[activeIndex]);
      }
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div ref={wrapper} className="relative">
      <div className="relative">
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-amber-600"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" strokeLinecap="round" />
        </svg>
        <input
          id={inputId}
          data-testid={`${testId}-input`}
          type="search"
          role="combobox"
          aria-expanded={open && trimmed.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label="기준역 검색"
          autoComplete="off"
          autoFocus={autoFocus}
          placeholder={placeholder}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            if (query.trim()) setOpen(true);
          }}
          onKeyDown={onKeyDown}
          className="input pl-9 pr-3 text-[13px]"
        />
      </div>

      {open && trimmed.length > 0 ? (
        <div
          id={listId}
          data-testid={`${testId}-results`}
          role="listbox"
          aria-label="역 검색 결과"
          className="mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-line bg-white p-1 shadow-[0_14px_34px_-16px_rgba(15,23,42,.35)]"
        >
          {results.length === 0 ? (
            <p className="px-2.5 py-3 text-[12px] text-slate-500">'{trimmed}'에 맞는 역이 없습니다.</p>
          ) : (
            <ul className="space-y-0.5">
              {results.map((station, index) => {
                const selected = selectedIds.includes(station.id);
                return (
                  <li key={station.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={index === activeIndex}
                      data-testid={`${testId}-option-${station.id}`}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => choose(station)}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition ${
                        index === activeIndex ? "bg-amber-50" : "hover:bg-panel"
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-semibold text-navy-900">
                          {stationLabel(station)}
                        </span>
                        <span className="block text-[10px] text-slate-500">
                          {station.region ?? "서울"}
                          {station.area && station.area !== station.region ? ` ${station.area}` : ""}
                        </span>
                      </span>
                      {selected ? <span className="badge badge-brand">선택됨</span> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
