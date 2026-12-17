"use client";

import { useEffect, useMemo } from "react";
import { Circle, MapContainer, Marker, Popup, TileLayer, Tooltip, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { TILE_ATTRIBUTION, TILE_URL } from "@/lib/constants";
import { fmtDistance, fmtMoney, fmtMoneyShort } from "@/lib/format";
import { fitGrade } from "@/lib/rules/score";
import type { FilteredListing, Station } from "@/lib/types";

type Props = {
  stations: Station[];
  radiusKm: number;
  listings: FilteredListing[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

const COLORS = {
  high: "#0f7a5a",
  mid: "#c08a25",
  low: "#7d8798",
};

function priceOf(item: FilteredListing): number {
  return item.listing.dealType === "sale" ? item.listing.salePrice ?? 0 : item.listing.deposit;
}

function makeIcon(score: number, label: string) {
  const color = COLORS[fitGrade(score)];
  return L.divIcon({
    className: "",
    html: `<div class="map-pin" style="background:${color};width:28px;height:28px">${label}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function anchorIcon(name: string) {
  return L.divIcon({
    className: "",
    html: `<div class="map-anchor" aria-hidden="true"></div>`,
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

export default function LeafletMap({ stations, radiusKm, listings, selectedId, onSelect }: Props) {
  const active = stations.length > 0 ? stations : [];
  const center: [number, number] = useMemo(() => {
    if (active.length === 0) return [37.5088, 126.8912];
    const lat = active.reduce((sum, s) => sum + s.lat, 0) / active.length;
    const lng = active.reduce((sum, s) => sum + s.lng, 0) / active.length;
    return [lat, lng];
  }, [active]);

  const zoom = radiusKm <= 1 ? 15 : radiusKm <= 2 ? 14 : radiusKm <= 3 ? 13 : 12;

  return (
    <MapContainer center={center} zoom={zoom} scrollWheelZoom={false} className="h-full w-full" attributionControl>
      <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />
      <ViewController center={center} zoom={zoom} />
      {active.map((station) => (
        <Circle
          key={`circle-${station.id}`}
          center={[station.lat, station.lng]}
          radius={radiusKm * 1000}
          pathOptions={{ color: "#1a3766", weight: 1.5, fillColor: "#1a3766", fillOpacity: 0.06 }}
        />
      ))}
      {active.map((station) => (
        <Marker key={station.id} position={[station.lat, station.lng]} icon={anchorIcon(station.name)}>
          <Tooltip permanent direction="top" offset={[0, -8]} opacity={0.9}>
            {station.name}
          </Tooltip>
        </Marker>
      ))}
      {listings.map((item) => (
        <Marker
          key={item.listing.id}
          position={[item.listing.location.lat, item.listing.location.lng]}
          icon={makeIcon(item.fit.score, String(item.fit.score))}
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
              <p className={item.listing.id === selectedId ? "mt-1 font-bold text-navy-700" : "mt-1 font-semibold"}>
                적합도 {item.fit.score}
              </p>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
