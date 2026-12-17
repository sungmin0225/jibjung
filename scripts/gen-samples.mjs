/**
 * 데모 샘플 매물 생성기 (가상 데이터)
 * - 실제 단지명, 번지, 동호수를 쓰지 않는다.
 * - 좌표는 기준역에서 반경 안 임의 방향으로 오프셋을 준 가상 위치다.
 * 실행: node scripts/gen-samples.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const dataDir = join(root, "public", "data");

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261218);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const between = (min, max) => min + rand() * (max - min);
const round1 = (n) => Math.round(n * 10) / 10;
const roundTo = (n, unit) => Math.round(n / unit) * unit;

const STATIONS = [
  {
    id: "st-sindorim",
    name: "신도림역",
    lines: "1호선, 2호선",
    lat: 37.5088,
    lng: 126.8912,
    dongs: ["신도림동", "구로동", "문래동", "대림동"],
    priceFactor: 1.0,
  },
  {
    id: "st-yeongdeungpo-guoffice",
    name: "영등포구청역",
    lines: "2호선, 5호선",
    lat: 37.5251,
    lng: 126.8963,
    dongs: ["영등포동", "당산동", "양평동", "문래동"],
    priceFactor: 1.02,
  },
  {
    id: "st-dangsan",
    name: "당산역",
    lines: "2호선, 9호선",
    lat: 37.5345,
    lng: 126.9027,
    dongs: ["당산동", "양평동", "영등포동"],
    priceFactor: 1.06,
  },
  {
    id: "st-sadang",
    name: "사당역",
    lines: "2호선, 4호선",
    lat: 37.4765,
    lng: 126.9816,
    dongs: ["사당동", "남성동", "상도동", "흑석동"],
    priceFactor: 1.03,
  },
  {
    id: "st-hongdae",
    name: "홍대입구역",
    lines: "2호선, 공항철도, 경의중앙선",
    lat: 37.5572,
    lng: 126.9245,
    dongs: ["서교동", "동교동", "연남동", "합정동"],
    priceFactor: 1.11,
  },
];

const BUILDING = [
  { type: "officetel", weight: 45, area: [19, 30], unit: 620, rooms: 1 },
  { type: "villa", weight: 33, area: [24, 59], unit: 600, rooms: 2 },
  { type: "apt", weight: 13, area: [55, 84], unit: 700, rooms: 2 },
  { type: "house", weight: 9, area: [28, 45], unit: 520, rooms: 1 },
];

function weightedBuilding() {
  const total = BUILDING.reduce((s, b) => s + b.weight, 0);
  let r = rand() * total;
  for (const b of BUILDING) {
    r -= b.weight;
    if (r <= 0) return b;
  }
  return BUILDING[0];
}

function dealType() {
  const r = rand();
  if (r < 0.57) return "jeonse";
  if (r < 0.86) return "monthly";
  return "sale";
}

function offsetCoord(lat, lng, distanceKm, bearingRad) {
  const dLat = (distanceKm * Math.cos(bearingRad)) / 111.32;
  const dLng = (distanceKm * Math.sin(bearingRad)) / (111.32 * Math.cos((lat * Math.PI) / 180));
  return { lat: round1((lat + dLat) * 10000) / 10000, lng: round1((lng + dLng) * 10000) / 10000 };
}

const DESCRIPTIONS = {
  good: [
    "역에서 걸어서 7분 거리, 채광 좋은 남향 세대입니다. 최근 도배와 장판을 새로 했고 관리 상태가 깔끔합니다.",
    "조용한 주택가 안쪽에 있어 생활 소음이 적습니다. 편의점과 마트가 가까워 1인 가구가 살기 편한 구조입니다.",
    "버스 정류장과 지하철이 가까워 출퇴근이 편합니다. 주차 1대 가능하고 CCTV가 설치되어 있습니다.",
    "리모델링 후 첫 입주 세대입니다. 냉장고, 세탁기, 에어컨이 기본 옵션으로 들어가 있습니다.",
    "보안 게이트와 공동 현관 잠금장치가 있습니다. 주변에 공원이 있어 산책하기 좋습니다.",
  ],
  high_jeonse_ratio: [
    "급하게 내놓은 매물이라 시세보다 조건이 좋습니다. 집주인 사정으로 빠른 계약을 원합니다.",
    "보증금 조정이 가능하다고 합니다. 매매 시세 대비 조건을 잘 살펴보시고 문의 주세요.",
  ],
  violation_building: [
    "건축물대장상 일부 증축된 부분이 있다고 합니다. 사용에 문제는 없다는 설명입니다.",
    "옥상에 경량 구조물이 설치되어 있습니다. 관리사무소에서 관리 중이라고 합니다.",
  ],
  high_fee: [
    "관리비에 수도, 인터넷, 청소비가 포함되어 있습니다. 냉난방은 별도입니다.",
    "관리비가 면적 대비 조금 있는 편이지만 경비와 청소 인력이 상주한다고 합니다.",
  ],
  special_term_risk: [
    "현 시설 상태로 계약하며, 입주 후 수리는 임차인 부담이라는 조건이 있습니다.",
    "보증금 반환은 신규 임차인이 들어오는 시점에 한다는 특약을 요구하고 있습니다.",
  ],
  low_price_vs_market: [
    "같은 동네 다른 매물보다 보증금이 낮게 나와 있습니다. 조건을 확인해 보세요.",
    "집주인이 해외에 있어 대리인이 계약을 진행한다고 합니다.",
  ],
};

const SPECIAL_TERMS = {
  special_term_risk: [
    "현 시설 상태로 계약하며, 입주 후 발생하는 수선은 임차인이 부담한다.",
    "보증금 반환은 신규 임차인이 입주하는 시점에 지급한다.",
    "근저당 말소는 잔금일 이후 30일 이내에 처리한다.",
  ],
  normal: [
    "계약 기간 중 임대료 인상은 없으며, 갱신 시 협의한다.",
    "관리비는 매월 말일까지 납부한다.",
  ],
};

const listings = [];
let counter = 1;

for (const station of STATIONS) {
  for (let i = 0; i < 50; i += 1) {
    const b = weightedBuilding();
    const type = dealType();
    const areaM2 = round1(between(b.area[0], b.area[1]));
    const rooms = areaM2 < 38 ? 1 : areaM2 < 66 ? 2 : 3;
    const distanceKm = 0.2 + Math.pow(rand(), 1.7) * 4.5;
    const bearing = rand() * Math.PI * 2;
    const pos = offsetCoord(station.lat, station.lng, distanceKm, bearing);
    const dongName = pick(station.dongs);
    const priceFactor = station.priceFactor * between(0.9, 1.12);

    const jeonseDeposit = roundTo(areaM2 * b.unit * priceFactor, 100);
    let deposit = 0;
    let monthlyRent = 0;
    let salePrice = null;
    if (type === "jeonse") {
      deposit = jeonseDeposit;
    } else if (type === "monthly") {
      // 보증금은 실제 시장에서 흔한 구간으로 두고, 월세로 조정한다.
      const band = pick([500, 1000, 1000, 1000, 1500]);
      deposit = band;
      monthlyRent = roundTo((jeonseDeposit - band) * between(0.045, 0.055) / 12, 5);
    } else {
      deposit = 0;
      salePrice = roundTo(jeonseDeposit * between(1.42, 1.72), 500);
    }

    const maintenanceFee = roundTo(areaM2 * between(0.3, 0.55) * (b.type === "apt" ? 1.25 : 1), 1);
    const builtYear = Math.floor(between(1993, 2023));
    const totalFloors = b.type === "house" ? 4 : Math.floor(between(5, 25));
    const floor = Math.floor(between(1, totalFloors));
    const moveInImmediate = rand() < 0.38;
    const moveInMonthOffset = Math.floor(between(0, 4));

    // 시나리오 태그: 위험 시나리오 40%, 좋은 조건 60%
    const scenarioTags = [];
    const riskRoll = rand();
    if (riskRoll < 0.12) scenarioTags.push("high_jeonse_ratio");
    else if (riskRoll < 0.2) scenarioTags.push("violation_building");
    else if (riskRoll < 0.28) scenarioTags.push("high_fee");
    else if (riskRoll < 0.34) scenarioTags.push("special_term_risk");
    else if (riskRoll < 0.4) scenarioTags.push("low_price_vs_market");
    else scenarioTags.push("good_fit");

    let marketSalePriceRef = null;
    if (type !== "sale") {
      const ratio =
        scenarioTags.includes("high_jeonse_ratio")
          ? between(0.83, 0.95)
          : scenarioTags.includes("low_price_vs_market")
            ? between(1.4, 1.7)
            : between(1.12, 1.38);
      marketSalePriceRef = roundTo((type === "jeonse" ? deposit : jeonseDeposit) * ratio, 500);
    }

    // 역마다 다섯 건 중 한 건은 최근에 올라온 매물로 두어 신규 알림이 생기게 한다.
    const publishedOffsetDays = i % 5 === 0 ? Math.floor(between(0, 2)) : Math.floor(between(3, 14));

    const descKey = scenarioTags[0] === "good_fit" ? "good" : scenarioTags[0];
    const descParts = [pick(DESCRIPTIONS[descKey] ?? DESCRIPTIONS.good)];
    if (type === "monthly") descParts.push(`보증금 ${deposit}만 원, 월세 ${monthlyRent}만 원 조건입니다.`);
    if (scenarioTags.includes("high_fee")) descParts.push(`관리비는 월 ${maintenanceFee}만 원 수준입니다.`);
    descParts.push(`전용면적 ${areaM2}㎡, ${floor}층, ${builtYear}년 사용승인.`);
    if (scenarioTags.includes("special_term_risk")) descParts.push("계약서 특약에 아래와 같은 문구가 있습니다.");

    listings.push({
      id: `demo-L-${String(counter).padStart(4, "0")}`,
      isSample: true,
      dealType: type,
      buildingType: b.type,
      deposit: type === "sale" ? 0 : deposit,
      monthlyRent,
      salePrice,
      areaM2,
      rooms,
      floor,
      totalFloors,
      builtYear,
      maintenanceFee,
      moveIn: moveInImmediate
        ? { type: "immediate" }
        : { type: "date", date: `2027-0${Math.min(9, 1 + moveInMonthOffset)}-01` },
      location: { lat: pos.lat, lng: pos.lng, dongName, jitterM: Math.round(distanceKm * 1000) },
      anchorStationId: station.id,
      nearestStation: { name: station.name, distanceM: Math.round(distanceKm * 1000) },
      derivedFrom: {
        tradeStatId: `stat-${station.id}-${b.type}`,
        method: rand() < 0.5 ? "median_band" : "range_sample",
      },
      publishedOffsetDays,
      scenarioTags,
      description: descParts.join(" "),
      specialTerms: scenarioTags.includes("special_term_risk") ? SPECIAL_TERMS.special_term_risk : SPECIAL_TERMS.normal,
      marketSalePriceRef,
    });
    counter += 1;
  }
}

// 반경 시세 통계 (데모: 샘플 매물 분포에서 중위값 산출)
const stats = [];
for (const station of STATIONS) {
  for (const b of BUILDING) {
    for (const type of ["jeonse", "monthly", "sale"]) {
      const rows = listings.filter(
        (l) =>
          l.anchorStationId === station.id &&
          l.buildingType === b.type &&
          l.dealType === type,
      );
      const value = (l) => (type === "sale" ? l.salePrice ?? 0 : l.deposit);
      const values = rows.map(value).sort((a, b2) => a - b2);
      const median = values.length ? values[Math.floor(values.length / 2)] : 0;
      stats.push({
        id: `stat-${station.id}-${b.type}-${type}`,
        stationId: station.id,
        buildingType: b.type,
        dealType: type,
        medianDeposit: median,
        medianMonthlyRent: type === "monthly" ? Math.round(rows.reduce((s, l) => s + l.monthlyRent, 0) / Math.max(1, rows.length)) : 0,
        sampleCount: values.length,
        asOf: "2026-11-30",
      });
    }
  }
}

mkdirSync(join(dataDir, "listings"), { recursive: true });
mkdirSync(join(dataDir, "trades"), { recursive: true });

writeFileSync(join(dataDir, "stations.json"), JSON.stringify({ asOf: "2026-12-01", stations: STATIONS }, null, 2));
writeFileSync(
  join(dataDir, "listings", "sample.json"),
  JSON.stringify(
    {
      asOf: "2026-12-18",
      note: "공공 실거래 통계를 바탕으로 만든 가상 매물입니다. 실제 단지명, 번지, 동호수를 쓰지 않았습니다.",
      count: listings.length,
      listings,
    },
    null,
    2,
  ),
);
writeFileSync(join(dataDir, "trades", "stats.json"), JSON.stringify({ asOf: "2026-11-30", note: "데모용 요약 통계", stats }, null, 2));

console.log(`listings: ${listings.length}`);
console.log(`stats: ${stats.length}`);
console.log(`risk tag ratio: ${(listings.filter((l) => !l.scenarioTags.includes("good_fit")).length / listings.length * 100).toFixed(1)}%`);
