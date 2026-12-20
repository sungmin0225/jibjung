#!/usr/bin/env node
/**
 * 전국 도시철도 역 데이터셋 생성기.
 *
 * 원본: https://gist.github.com/nemorize/ac5f39ff62b6bf82dc496d10c69b2b46 (CC0-1.0)
 * - 역명, 지역(시/구), 노선, 위경도를 담은 JSON5 형식 목록을 정규화한다.
 * - 같은 역이 노선별로 쪼개져 있으면 하나로 합치고, 다른 도시의 동명 역은 라벨로 구분한다.
 * - 서비스 데모 기준역 5곳은 기존 id(st-sindorim 등)를 유지한다.
 *
 * 실행: node scripts/build-korean-stations.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const rawPath = path.join(__dirname, ".data", "stations_raw.txt");
const outPath = path.join(root, "lib", "data", "stations-korea.json");
const SOURCE_URL = "https://gist.githubusercontent.com/nemorize/ac5f39ff62b6bf82dc496d10c69b2b46/raw";

const DEMO_MATCH = new Map([
  ["서울|신도림", "st-sindorim"],
  ["서울|영등포구청", "st-yeongdeungpo-guoffice"],
  ["서울|당산", "st-dangsan"],
  ["서울|사당", "st-sadang"],
  ["서울|홍대입구", "st-hongdae"],
]);

/** 원본에 빠져 있거나 이름이 다른 주요 역 보충 (Nominatim 조회 좌표, 사당은 기존 stations.json 값). */
const MANUAL_ADDITIONS = [
  { name: "사당", city: "서울", region: "서울", areas: ["동작구", "관악구"], lines: ["2호선", "4호선"], lat: 37.4765, lng: 126.9816 },
  { name: "수원", city: "서울", region: "경기", areas: ["수원시"], lines: ["1호선", "수인분당선"], lat: 37.2655, lng: 127.0002 },
  { name: "광교중앙", city: "서울", region: "경기", areas: ["수원시"], lines: ["신분당선"], lat: 37.2886, lng: 127.0515 },
  { name: "종합운동장", city: "부산", region: "부산", areas: ["연제구"], lines: ["2호선"], lat: 35.1909, lng: 129.0666 },
];

const SEOUL_DISTRICTS = new Set([
  "강남구", "강동구", "강북구", "강서구", "관악구", "광진구", "구로구", "금천구", "노원구", "도봉구",
  "동대문구", "동작구", "마포구", "서대문구", "서초구", "성동구", "성북구", "송파구", "양천구", "영등포구",
  "용산구", "은평구", "종로구", "중구", "중랑구",
]);
const INCHEON_AREAS = new Set([
  "인천", "미추홀구", "연수구", "남동구", "부평구", "계양구", "서구", "동구", "강화군", "옹진군",
]);

const REGION_CODE = { 서울: "seoul", 경기: "gyeonggi", 인천: "incheon", 부산: "busan", 대구: "daegu", 대전: "daejeon", 광주: "gwangju" };
const REGION_ORDER = ["서울", "경기", "인천", "부산", "대구", "대전", "광주"];

const LINE_FIXES = {
  "경의중앙": "경의중앙선",
  "김포 골드라인": "김포골드라인",
  "신림역": "신림선",
  "의정부선": "의정부경전철",
  "부산김해경전철선": "부산김해경전철",
  "인천1호선": "인천 1호선",
  "인천2호선": "인천 2호선",
};

function parseJson5List(text) {
  const cleaned = text
    .replace(/\/\/.*$/gm, "")
    .replace(/'/g, '"')
    .replace(/,\s*([}\]])/g, "$1");
  return JSON.parse(cleaned);
}

function cleanName(name) {
  let out = name.trim();
  if (out === "구회의사당역") out = "국회의사당역";
  out = out.replace(/^영등포 구청역$/, "영등포구청역");
  out = out.replace(/\./g, (m, index, str) => (str.startsWith("4.19") && index === 1 ? "." : " "));
  out = out.replace(/\s+/g, " ").trim();
  out = out.replace(/역$/, "");
  return out;
}

function normalizeLine(line) {
  return LINE_FIXES[line] ?? line;
}

function formatLines(lines) {
  const unique = [...new Set(lines.map(normalizeLine))];
  const seoulNums = unique.filter((line) => /^\d호선$/.test(line)).map((line) => line.replace("호선", ""));
  const incheonNums = unique.filter((line) => /^인천 \d호선$/.test(line)).map((line) => line.replace("인천 ", "").replace("호선", ""));
  const others = unique.filter((line) => !/^(인천 )?\d호선$/.test(line));
  seoulNums.sort((a, b) => Number(a) - Number(b));
  incheonNums.sort((a, b) => Number(a) - Number(b));
  const parts = [];
  if (seoulNums.length === 1) parts.push(`${seoulNums[0]}호선`);
  else if (seoulNums.length > 1) parts.push(`${seoulNums.join(", ")}호선`);
  if (incheonNums.length === 1) parts.push(`인천 ${incheonNums[0]}호선`);
  else if (incheonNums.length > 1) parts.push(`인천 ${incheonNums.join(", ")}호선`);
  parts.push(...others);
  return parts.join(", ");
}

function regionOf(entry) {
  if (entry.city !== "서울") return entry.city;
  const lines = entry.lines.map(normalizeLine);
  if (lines.some((line) => line.startsWith("인천"))) return "인천";
  const areas = entry.areas ?? [];
  if (areas.some((area) => INCHEON_AREAS.has(area))) return "인천";
  if (areas.some((area) => SEOUL_DISTRICTS.has(area))) return "서울";
  return "경기";
}

function distanceMeters(a, b) {
  const dLat = (a.lat - b.lat) * 111_000;
  const dLng = (a.lng - b.lng) * 88_000;
  return Math.hypot(dLat, dLng);
}

async function main() {
  let rawText = fs.existsSync(rawPath) ? fs.readFileSync(rawPath, "utf8") : "";
  if (!rawText.trim()) {
    console.log("원본 데이터가 없어 내려받습니다:", SOURCE_URL);
    const response = await fetch(SOURCE_URL);
    if (!response.ok) throw new Error(`원본 데이터 내려받기 실패: ${response.status}`);
    rawText = await response.text();
    fs.mkdirSync(path.dirname(rawPath), { recursive: true });
    fs.writeFileSync(rawPath, rawText);
  }
  const raw = parseJson5List(rawText).map((entry) => ({
    ...entry,
    name: cleanName(entry.name),
    areas: (entry.areas ?? []).map((area) => (area === "소사구구" ? "소사구" : area)),
    lines: entry.lines.map(normalizeLine),
    region: regionOf(entry),
  }));

  for (const add of MANUAL_ADDITIONS) {
    const exists = raw.some((entry) => entry.region === add.region && entry.name === add.name);
    if (!exists) raw.push({ ...add, areas: add.areas });
  }

  // 같은 지역·역명이면 가까운 항목(1.5km 이내)은 환승역으로 합친다.
  const merged = [];
  const groups = new Map();
  for (const entry of raw) {
    const key = `${entry.region}|${entry.name}`;
    const list = groups.get(key) ?? [];
    const near = list.find((existing) => distanceMeters(existing, entry) <= 1500);
    if (near) {
      near.lines = [...new Set([...near.lines, ...entry.lines])];
      near.areas = [...new Set([...near.areas, ...entry.areas])];
      near.lat = (near.lat * near._count + entry.lat) / (near._count + 1);
      near.lng = (near.lng * near._count + entry.lng) / (near._count + 1);
      near._count += 1;
    } else {
      const item = { ...entry, _count: 1 };
      list.push(item);
      groups.set(key, list);
      merged.push(item);
    }
  }

  // 같은 지역·역명이 1.5km 넘게 떨어져 남은 경우(예: 부산 좌천 1호선/동해선) 구로 라벨을 구분한다.
  const sameRegionNameCount = new Map();
  for (const entry of merged) {
    const key = `${entry.region}|${entry.name}`;
    sameRegionNameCount.set(key, (sameRegionNameCount.get(key) ?? 0) + 1);
  }

  const usedIds = new Set();
  let demoStations = [];
  try {
    demoStations = JSON.parse(fs.readFileSync(path.join(root, "public", "data", "stations.json"), "utf8")).stations;
  } catch {
    demoStations = [];
  }
  const demoById = new Map(demoStations.map((station) => [station.id, station]));
  const stations = merged.map((entry) => {
    const key = `${entry.region}|${entry.name}`;
    const linesText = formatLines(entry.lines);
    const needsArea = (sameRegionNameCount.get(key) ?? 0) > 1;
    const area = entry.areas[0] ?? "";
    // 인천은 지역명이 이미 앞에 있으므로 괄호 안에서 '인천'을 한 번만 쓴다.
    let labelLines = linesText;
    if (entry.region === "인천") {
      const hasPlainLine = entry.lines.some((line) => /^\d호선$/.test(line));
      const hasIncheonLine = entry.lines.some((line) => /^인천 \d호선$/.test(line));
      if (hasIncheonLine && !hasPlainLine) labelLines = linesText.replace(/^인천 /, "");
      else if (hasIncheonLine) labelLines = linesText.replace(/인천 (\d)/g, "인천$1");
    }
    const label = needsArea && area
      ? `${entry.name} (${entry.region} ${area} ${labelLines})`
      : `${entry.name} (${entry.region} ${labelLines})`;
    const demoId = DEMO_MATCH.get(key);
    let id = demoId ?? `kr-${REGION_CODE[entry.region]}-${entry.name.replace(/\s+/g, "")}`;
    if (!demoId && usedIds.has(id)) {
      id = area ? `${id}-${area}` : `${id}-2`;
    }
    usedIds.add(id);
    const demo = demoId ? demoById.get(demoId) : null;
    return {
      id,
      name: entry.name,
      label,
      region: entry.region,
      lines: linesText,
      area,
      lat: Number((demo?.lat ?? entry.lat).toFixed(5)),
      lng: Number((demo?.lng ?? entry.lng).toFixed(5)),
    };
  });

  stations.sort((a, b) => {
    const regionDiff = REGION_ORDER.indexOf(a.region) - REGION_ORDER.indexOf(b.region);
    if (regionDiff !== 0) return regionDiff;
    return a.name.localeCompare(b.name, "ko");
  });

  const labels = new Set(stations.map((station) => station.label));
  if (labels.size !== stations.length) throw new Error("라벨이 겹치는 역이 있습니다.");
  for (const station of stations) {
    if (station.label.includes("·")) throw new Error(`가운뎃점이 남았습니다: ${station.label}`);
    if (!Number.isFinite(station.lat) || !Number.isFinite(station.lng)) throw new Error(`좌표 오류: ${station.label}`);
  }

  const payload = {
    asOf: "2026-12-01",
    source: "https://gist.github.com/nemorize/ac5f39ff62b6bf82dc496d10c69b2b46",
    license: "CC0-1.0",
    note: "전국 도시철도 역명·노선·위경도 목록. 2026-12 기준 수집본과 주요 누락 역을 보충한 데모용 데이터입니다.",
    count: stations.length,
    stations,
  };
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2) + "\n");
  console.log(`생성 완료: ${stations.length}개 역 -> ${path.relative(root, outPath)}`);
  for (const probe of ["교대", "시청", "종합운동장", "중앙"]) {
    const hits = stations.filter((station) => station.name === probe).map((station) => station.label);
    console.log(`${probe}:`, hits.join(" / "));
  }
}

await main();
