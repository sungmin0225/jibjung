import stationsKoreaJson from "@/lib/data/stations-korea.json";
import stationsJson from "@/public/data/stations.json";
import type { Station, StationRegion } from "@/lib/types";

type KoreanStationRecord = {
  id: string;
  name: string;
  label: string;
  region: StationRegion;
  lines: string;
  area: string;
  lat: number;
  lng: number;
};

/** 데모 매물·시세가 붙어 있는 대표 기준역 (빠른 선택 칩에 먼저 노출) */
export const PRESET_STATION_IDS = [
  "st-sindorim",
  "st-yeongdeungpo-guoffice",
  "st-dangsan",
  "st-sadang",
  "st-hongdae",
] as const;

const REGION_ORDER: StationRegion[] = ["서울", "경기", "인천", "부산", "대구", "대전", "광주"];

const demoStations = (stationsJson as { stations: Station[] }).stations;
const demoById = new Map(demoStations.map((station) => [station.id, station]));
const records = (stationsKoreaJson as { stations: KoreanStationRecord[] }).stations;

function regionPriceFactor(region: StationRegion): number {
  if (region === "서울") return 1;
  if (region === "경기" || region === "인천") return 0.9;
  return 0.8;
}

const mergedStations: Station[] = records.map((record) => {
  const demo = demoById.get(record.id);
  return {
    id: record.id,
    name: record.name,
    label: record.label,
    region: record.region,
    lines: record.lines,
    area: record.area,
    lat: record.lat,
    lng: record.lng,
    dongs: demo?.dongs ?? (record.area ? [record.area] : []),
    priceFactor: demo?.priceFactor ?? regionPriceFactor(record.region),
    isDemo: Boolean(demo),
  };
});

// 데모 기준역이 데이터셋에 빠져 있으면 기존 stations.json 값으로라도 채운다.
for (const demo of demoStations) {
  if (!mergedStations.some((station) => station.id === demo.id)) {
    mergedStations.push({
      ...demo,
      label: demo.label ?? `${demo.name.replace(/역$/, "")} (서울 ${demo.lines})`,
      region: demo.region ?? "서울",
      isDemo: true,
    });
  }
}

const presetIdSet = new Set<string>(PRESET_STATION_IDS);
const presets = PRESET_STATION_IDS.map((id) => mergedStations.find((station) => station.id === id)).filter(
  (station): station is Station => Boolean(station),
);
const rest = mergedStations
  .filter((station) => !presetIdSet.has(station.id))
  .sort((a, b) => {
    const regionDiff = REGION_ORDER.indexOf(a.region ?? "서울") - REGION_ORDER.indexOf(b.region ?? "서울");
    if (regionDiff !== 0) return regionDiff;
    return a.name.localeCompare(b.name, "ko");
  });

/** 빠른 선택 5곳 + 전국 도시철도 800여 곳 전체 목록 */
export const ALL_STATIONS: Station[] = [...presets, ...rest];
export const PRESET_STATIONS: Station[] = presets;

const stationMap = new Map(ALL_STATIONS.map((station) => [station.id, station]));

export function stationById(id: string): Station | undefined {
  return stationMap.get(id);
}

export function stationLabel(station: Station): string {
  if (station.label) return station.label;
  const region = station.region ? `${station.region} ` : "";
  return `${station.name} (${region}${station.lines})`;
}

export function stationDisplayName(station: Station): string {
  return stationLabel(station);
}

/** "교대역 " -> "교대", "부산 교대" -> ["부산", "교대"] */
function tokenize(query: string): string[] {
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((token) => token.replace(/역$/, ""))
    .filter(Boolean);
}

function compact(value: string): string {
  return value.replace(/\s+/g, "").toLowerCase();
}

/**
 * 역 이름·라벨·지역·구를 찾는 즉시 검색.
 * 같은 이름의 역이 다른 지역에 있으면 각각 돌려준다. 예: 교대 -> 서울, 부산, 대구
 */
export function searchStations(query: string, limit = 15): Station[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) return [];
  const compactQuery = tokens.join("");

  const scored: Array<{ station: Station; score: number; index: number }> = [];
  ALL_STATIONS.forEach((station, index) => {
    const name = compact(station.name);
    const haystack = compact(`${station.name} ${stationLabel(station)} ${station.region ?? ""} ${station.area ?? ""}`);
    if (!tokens.every((token) => haystack.includes(token))) return;

    let score = 10;
    if (name === compactQuery) score = 100;
    else if (name.startsWith(compactQuery)) score = 80;
    else if (name.includes(compactQuery)) score = 60;
    else if (compact(stationLabel(station)).includes(compactQuery)) score = 40;

    scored.push({ station, score, index });
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const regionA = REGION_ORDER.indexOf(a.station.region ?? "서울");
    const regionB = REGION_ORDER.indexOf(b.station.region ?? "서울");
    if (regionA !== regionB) return regionA - regionB;
    if (a.station.name.length !== b.station.name.length) return a.station.name.length - b.station.name.length;
    return a.index - b.index;
  });

  return scored.slice(0, limit).map((item) => item.station);
}
