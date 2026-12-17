import type { BuildingType, DealType, ExtractedListing } from "@/lib/types";

/** "1억 3,500" "1억3천" "13,500만" "13500" 같은 표기를 만원 단위 숫자로 바꾼다. */
export function parseKoreanAmount(input: string): number | null {
  const text = input.replace(/\s+/g, " ").trim();
  if (!text) return null;

  const eok = text.match(/(\d+(?:\.\d+)?)\s*억(?:\s*(\d[\d,]*)\s*(천)?\s*(만)?)?/);
  if (eok) {
    const eokPart = Number(eok[1]) * 10000;
    let manPart = 0;
    if (eok[2]) {
      manPart = Number(eok[2].replace(/,/g, ""));
      if (eok[3]) manPart *= 1000;
    }
    const total = eokPart + manPart;
    if (!Number.isNaN(total)) return Math.round(total);
  }

  const cheonman = text.match(/(\d[\d,]*)\s*천\s*만/);
  if (cheonman?.[1]) return Number(cheonman[1].replace(/,/g, "")) * 1000;

  const man = text.match(/(\d[\d,]*)\s*만/);
  if (man?.[1]) return Number(man[1].replace(/,/g, ""));

  const plain = text.match(/^(\d[\d,]*)$/);
  if (plain?.[1]) return Number(plain[1].replace(/,/g, ""));

  return null;
}

function detectDealType(text: string): DealType | null {
  if (/월세/.test(text)) return "monthly";
  if (/전세/.test(text)) return "jeonse";
  if (/매매|급매/.test(text)) return "sale";
  return null;
}

function detectBuildingType(text: string): BuildingType | null {
  if (/오피스텔/.test(text)) return "officetel";
  if (/아파트/.test(text)) return "apt";
  if (/빌라|연립|다세대/.test(text)) return "villa";
  if (/단독|다가구/.test(text)) return "house";
  return null;
}

function extractArea(text: string): number | null {
  const m2 = text.match(/(\d+(?:\.\d+)?)\s*(?:㎡|m2|m²|제곱미터)/i);
  if (m2) {
    const value = Number(m2[1]);
    if (!Number.isNaN(value) && value > 0) return Math.round(value * 10) / 10;
  }
  const pyeong = text.match(/(\d+(?:\.\d+)?)\s*평/);
  if (pyeong) {
    const value = Number(pyeong[1]) * 3.3058;
    if (!Number.isNaN(value) && value > 0) return Math.round(value * 10) / 10;
  }
  return null;
}

function extractFloor(text: string): string | null {
  const both = text.match(/(\d+)\s*\/\s*(\d+)\s*층/);
  if (both) return `${both[1]}/${both[2]}층`;
  const single = text.match(/(\d+|저|중|고)\s*층/);
  if (single) return `${single[1]}층`;
  return null;
}

function extractMoveIn(text: string): string | null {
  if (/즉시\s*입주|바로\s*입주/.test(text)) return null;
  const full = text.match(/(20\d{2})[-.년]\s*(\d{1,2})[-.월]\s*(\d{1,2})?/);
  if (full) {
    const month = String(full[2]).padStart(2, "0");
    const day = String(full[3] ?? "1").padStart(2, "0");
    return `${full[1]}-${month}-${day}`;
  }
  const monthOnly = text.match(/(\d{1,2})\s*월\s*(초|중|말)?\s*입주/);
  if (monthOnly) {
    const month = String(monthOnly[1]).padStart(2, "0");
    return `2027-${month}-01`;
  }
  return null;
}

function extractSpecialTerms(text: string): string[] {
  const lines = text
    .split(/[\n\r]+|(?<=[.!?])\s+/)
    .map((line) => line.trim())
    .filter(Boolean);
  const keywords = ["특약", "하기로 한다", "조건", "임차인 부담", "원상복구", "현 시설", "신규 임차인", "근저당"];
  return lines.filter((line) => keywords.some((k) => line.includes(k))).slice(0, 6);
}

/** 붙여넣은 매물 설명에서 필드를 뽑는다. 뽑지 못한 값은 null로 두고 사용자가 확인 화면에서 고친다. */
export function extractListing(text: string): ExtractedListing {
  const normalized = text.replace(/\u00a0/g, " ");
  const dealType = detectDealType(normalized);

  let deposit: number | null = null;
  let monthlyRent: number | null = null;
  let salePrice: number | null = null;

  // "1000/60" 형태
  const slash = normalized.match(/(\d[\d,]*)\s*\/\s*(\d[\d,]*)/);
  if (slash && /월세|보증금/.test(normalized)) {
    deposit = parseKoreanAmount(slash[1] ?? "");
    monthlyRent = parseKoreanAmount(slash[2] ?? "");
  }

  if (deposit === null) {
    const depositMatch = normalized.match(/(?:보증금|전세|보세|보증)\s*[:：]?\s*([0-9억천만,\.\s]{1,16})/);
    if (depositMatch?.[1]) {
      const parsed = parseKoreanAmount(depositMatch[1]);
      if (parsed !== null) deposit = parsed;
    }
  }

  if (monthlyRent === null) {
    const rentMatch = normalized.match(/월세\s*[:：]?\s*([0-9억천만,\.\s]{1,16})/);
    if (rentMatch?.[1]) {
      const parsed = parseKoreanAmount(rentMatch[1]);
      if (parsed !== null) monthlyRent = parsed;
    }
  }

  if (dealType === "sale") {
    const saleMatch = normalized.match(/(?:매매가|매매|급매)\s*[:：]?\s*([0-9억천만,\.\s]{1,16})/);
    if (saleMatch?.[1]) {
      const parsed = parseKoreanAmount(saleMatch[1]);
      if (parsed !== null) salePrice = parsed;
    }
  }

  const feeMatch = normalized.match(/관리비\s*[:：]?\s*([0-9억천만,\.\s]{1,16})/);
  const maintenanceFee = feeMatch?.[1] ? parseKoreanAmount(feeMatch[1]) : null;

  const addressMatch = normalized.match(/([가-힣]+(?:동|가))\s*(?:[0-9-]+)?/);

  return {
    dealType: dealType ?? (monthlyRent ? "monthly" : deposit ? "jeonse" : salePrice ? "sale" : null),
    deposit,
    monthlyRent,
    salePrice,
    areaM2: extractArea(normalized),
    floor: extractFloor(normalized),
    buildingType: detectBuildingType(normalized),
    maintenanceFee,
    moveInDate: extractMoveIn(normalized),
    address: addressMatch?.[1] ?? null,
    specialTerms: extractSpecialTerms(normalized),
    userKnown: {},
  };
}

/** 확인 화면에서 사용자가 고친 값을 반영한다. */
export function mergeExtracted(base: ExtractedListing, patch: Partial<ExtractedListing>): ExtractedListing {
  return {
    ...base,
    ...patch,
    userKnown: { ...base.userKnown, ...(patch.userKnown ?? {}) },
    specialTerms: patch.specialTerms ?? base.specialTerms,
  };
}
