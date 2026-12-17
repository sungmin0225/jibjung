"use client";

import dynamic from "next/dynamic";
import type { FilteredListing, Station } from "@/lib/types";

const LeafletMap = dynamic(() => import("@/components/map/LeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#e8eef6] text-[12px] text-slate-500">
      지도를 불러오는 중입니다
    </div>
  ),
});

export function MapPanel(props: {
  stations: Station[];
  radiusKm: number;
  listings: FilteredListing[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="h-full w-full overflow-hidden rounded-2xl border border-line bg-white">
      <LeafletMap {...props} />
    </div>
  );
}
