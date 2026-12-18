"use client";

import dynamic from "next/dynamic";
import type { FilteredListing, Station } from "@/lib/types";

const LeafletMap = dynamic(() => import("@/components/map/LeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#e9eef5] text-[12px] text-slate-500">
      지도를 불러오는 중입니다
    </div>
  ),
});

export function MapPanel(props: {
  stations: Station[];
  allStations?: Station[];
  radiusKm: number;
  listings: FilteredListing[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  pickMode?: boolean;
  onPickStation?: (id: string) => void;
  onCancelPick?: () => void;
}) {
  const { pickMode = false, onCancelPick } = props;
  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-line bg-white">
      <LeafletMap {...props} />
      {pickMode ? (
        <div className="map-hint" role="status">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500 text-[11px] font-bold text-navy-900">
            +
          </span>
          <span className="min-w-0 flex-1 leading-snug">
            지도에서 중심으로 삼을 곳을 누르세요. 가장 가까운 역으로 기준역이 바뀝니다.
          </span>
          <button type="button" className="btn btn-secondary btn-sm shrink-0" onClick={onCancelPick}>
            취소
          </button>
        </div>
      ) : null}
    </div>
  );
}
