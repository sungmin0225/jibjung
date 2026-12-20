"use client";

import { useEffect, useMemo } from "react";
import { Circle, MapContainer, Marker, Popup, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { TILE_ATTRIBUTION, TILE_URL } from "@/lib/constants";
import { fmtDistance, fmtMoney, fmtMoneyShort } from "@/lib/format";
import { fitGrade } from "@/lib/rules/score";
import type { FilteredListing, Station } from "@/lib/types";

type Props = {
  stations: Station[];
  allStations?: Station[];
  radiusKm: number;
  listings: FilteredListing[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  pickMode?: boolean;
  onPickStation?: (id: string) => void;
};

/** 적합도는 핀 테두리 색으로, 핀 자체는 브랜드 앰버 골드로 그린다. */
const GRADE_RING = {
  high: "#0D9488",
  mid: "#D97706",
  low: "#94A3B8",
} as const;

function priceOf(item: FilteredListing): number {
  return item.listing.dealType === "sale" ? item.listing.salePrice ?? 0 : item.listing.deposit;
}

function makeIcon(score: number, label: string, hitSize: number, pinSize: number) {
  const ring = GRADE_RING[fitGrade(score)];
  // 모바일(coarse pointer)에서는 보이는 핀은 36px, 누를 수 있는 영역은 44px로 키운다.
  return L.divIcon({
    className: "",
    html: `<div style="width:${hitSize}px;height:${hitSize}px;display:flex;align-items:center;justify-content:center"><div class="map-pin" style="width:${pinSize}px;height:${pinSize}px;box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 2px 6px rgba(15,23,42,.35),0 0 0 2px ${ring}">${label}</div></div>`,
    iconSize: [hitSize, hitSize],
    iconAnchor: [hitSize / 2, hitSize / 2],
  });
}

function anchorIcon(inactive: boolean) {
  return L.divIcon({
    className: "",
    html: `<div class="map-anchor${inactive ? " map-anchor-inactive" : ""}" aria-hidden="true"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    tooltipAnchor: [10, 0],
  });
}

function ViewController({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [map, center, zoom]);
  return null;
}

/** 지도에서 중심을 고르는 동안 누른 지점과 가장 가까운 역을 기준역으로 올려보낸다. */
function PickHandler({ allStations, onPick }: { allStations: Station[]; onPick: (id: string) => void }) {
  useMapEvents({
    click(event) {
      let nearest: Station | null = null;
      let best = Number.POSITIVE_INFINITY;
      for (const station of allStations) {
        const distance = event.latlng.distanceTo(L.latLng(station.lat, station.lng));
        if (distance < best) {
          best = distance;
          nearest = station;
        }
      }
      if (nearest) onPick(nearest.id);
    },
  });
  return null;
}

/**
 * react-leaflet의 MapContainer는 마운트 시점의 className만 컨테이너에 반영하므로,
 * 고르기 모드가 바뀔 때마다 Leaflet 컨테이너 DOM에 직접 클래스를 붙이고 뗀다.
 */
function PickModeClass({ active }: { active: boolean }) {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    container.classList.toggle("map-picking", active);
    return () => {
      container.classList.remove("map-picking");
    };
  }, [active, map]);
  return null;
}

export default function LeafletMap({
  stations,
  allStations = [],
  radiusKm,
  listings,
  selectedId,
  onSelect,
  pickMode = false,
  onPickStation,
}: Props) {
  const active = stations;
  const center: [number, number] = useMemo(() => {
    if (active.length === 0) return [37.5088, 126.8912];
    const lat = active.reduce((sum, s) => sum + s.lat, 0) / active.length;
    const lng = active.reduce((sum, s) => sum + s.lng, 0) / active.length;
    return [lat, lng];
  }, [active]);

  const zoom = radiusKm <= 1 ? 15 : radiusKm <= 2 ? 14 : radiusKm <= 3 ? 13 : 12;
  const anchorStations = pickMode && allStations.length > 0 ? allStations : active;
  const touchFriendly =
    typeof window !== "undefined" && (window.matchMedia("(pointer: coarse)").matches || window.innerWidth <= 1023);
  const pinHitSize = touchFriendly ? 44 : 28;
  const pinSize = touchFriendly ? 36 : 28;

  return (
    <MapContainer
      center={center}
      zoom={zoom}
      scrollWheelZoom={false}
      className="h-full w-full"
      attributionControl
    >
      <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />
      <ViewController center={center} zoom={zoom} />
      <PickModeClass active={pickMode} />
      {pickMode && onPickStation ? <PickHandler allStations={allStations} onPick={onPickStation} /> : null}
      {active.map((station) => (
        <Circle
          key={`circle-${station.id}`}
          center={[station.lat, station.lng]}
          radius={radiusKm * 1000}
          pathOptions={{ color: "#F59E0B", weight: 2, fillColor: "#FBBF24", fillOpacity: 0.12, dashArray: "6 5" }}
        />
      ))}
      {anchorStations.map((station) => (
        <Marker
          key={`anchor-${station.id}`}
          position={[station.lat, station.lng]}
          icon={anchorIcon(!active.some((s) => s.id === station.id))}
        >
          <Tooltip permanent direction="top" offset={[0, -8]} opacity={0.95}>
            {station.name}
          </Tooltip>
        </Marker>
      ))}
      {listings.map((item) => (
        <Marker
          key={item.listing.id}
          position={[item.listing.location.lat, item.listing.location.lng]}
          icon={makeIcon(item.fit.score, String(item.fit.score), pinHitSize, pinSize)}
          eventHandlers={{ click: () => onSelect(item.listing.id) }}
        >
          <Popup>
            <div className="min-w-[180px] text-[12px] leading-relaxed">
              <p className="font-bold text-navy-900">
                {item.listing.dealType === "sale" ? "매매 " : item.listing.dealType === "monthly" ? "월세 " : "전세 "}
                {item.listing.dealType === "monthly"
                  ? `${fmtMoneyShort(item.listing.deposit)} / ${item.listing.monthlyRent}만`
                  : fmtMoney(priceOf(item))}
              </p>
              <p className="text-slate-600">
                {item.listing.location.dongName}, {Math.round(item.listing.areaM2)}㎡
              </p>
              <p className="text-slate-500">
                {item.listing.nearestStation.name} {fmtDistance(item.listing.nearestStation.distanceM)}
              </p>
              <p className={item.listing.id === selectedId ? "mt-1 font-bold text-amber-700" : "mt-1 font-semibold"}>
                적합도 {item.fit.score}
              </p>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
