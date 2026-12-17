import type { BandDef } from "@/lib/types";

/** 연소득 구간 (단위: 만원, 상한값) */
export const INCOME_BANDS: BandDef[] = [
  { code: "band_1", label: "2천만 원 이하", ceiling: 2000 },
  { code: "band_2", label: "2천만 원 초과 3천만 원 이하", ceiling: 3000 },
  { code: "band_3", label: "3천만 원 초과 4천만 원 이하", ceiling: 4000 },
  { code: "band_4", label: "4천만 원 초과 5천만 원 이하", ceiling: 5000 },
  { code: "band_5", label: "5천만 원 초과 6천만 원 이하", ceiling: 6000 },
  { code: "band_6", label: "6천만 원 초과 7천5백만 원 이하", ceiling: 7500 },
  { code: "band_7", label: "7천5백만 원 초과 8천5백만 원 이하", ceiling: 8500 },
  { code: "band_8", label: "8천5백만 원 초과 1억 원 이하", ceiling: 10000 },
  { code: "band_9", label: "1억 원 초과", ceiling: 99999 },
];

/** 총자산 구간 (단위: 만원, 상한값) */
export const ASSET_BANDS: BandDef[] = [
  { code: "band_1", label: "5천만 원 이하", ceiling: 5000 },
  { code: "band_2", label: "5천만 원 초과 1억 원 이하", ceiling: 10000 },
  { code: "band_3", label: "1억 원 초과 2억 원 이하", ceiling: 20000 },
  { code: "band_4", label: "2억 원 초과 3억 4,500만 원 이하", ceiling: 34500 },
  { code: "band_5", label: "3억 4,500만 원 초과 5억 1,100만 원 이하", ceiling: 51100 },
  { code: "band_6", label: "5억 1,100만 원 초과", ceiling: 99999 },
];

export const CAR_BANDS: BandDef[] = [
  { code: "none", label: "차량 없음", ceiling: 0 },
  { code: "band_1", label: "2천만 원 이하", ceiling: 2000 },
  { code: "band_2", label: "2천만 원 초과 4천만 원 이하", ceiling: 4000 },
  { code: "band_3", label: "4천만 원 초과", ceiling: 99999 },
];

export const HOUSEHOLD_LABELS: Record<string, string> = {
  single: "1인 가구",
  pre_married: "예비 신혼부부",
  newlywed: "신혼부부",
  with_children: "자녀가 있는 가구",
  other: "기타",
};

export const MARRIAGE_LABELS: Record<string, string> = {
  single: "미혼",
  pre: "결혼 예정",
  married: "기혼",
};

export const SPECIAL_FLAGS: Array<{ code: string; label: string }> = [
  { code: "sme", label: "중소기업 또는 중견기업 재직" },
  { code: "first_home", label: "생애최초 주택구입" },
  { code: "two_child", label: "2자녀 이상" },
  { code: "newborn", label: "2024년 이후 출생아 있음" },
  { code: "basic_livelihood", label: "기초생활수급 또는 차상위" },
  { code: "single_parent", label: "한부모 가구" },
  { code: "multi_cultural", label: "다문화 가구" },
];

export function bandByCode(bands: BandDef[], code: string | null): BandDef | null {
  if (!code) return null;
  return bands.find((b) => b.code === code) ?? null;
}

export function bandCeiling(bands: BandDef[], code: string | null): number | null {
  return bandByCode(bands, code)?.ceiling ?? null;
}

export function bandLabel(bands: BandDef[], code: string | null): string {
  return bandByCode(bands, code)?.label ?? "모름";
}

export function incomeLabel(code: string | null): string {
  return bandLabel(INCOME_BANDS, code);
}

export function assetLabel(code: string | null): string {
  return bandLabel(ASSET_BANDS, code);
}
