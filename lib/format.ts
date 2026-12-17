export function fmtMoney(manwon: number | null | undefined): string {
  if (manwon === null || manwon === undefined || Number.isNaN(manwon)) return "-";
  if (manwon === 0) return "0원";
  const sign = manwon < 0 ? "-" : "";
  const value = Math.abs(Math.round(manwon));
  const eok = Math.floor(value / 10000);
  const man = value % 10000;
  if (eok > 0 && man > 0) return `${sign}${eok}억 ${man.toLocaleString("ko-KR")}만 원`;
  if (eok > 0) return `${sign}${eok}억 원`;
  return `${sign}${man.toLocaleString("ko-KR")}만 원`;
}

export function fmtMoneyShort(manwon: number | null | undefined): string {
  if (manwon === null || manwon === undefined) return "-";
  const value = Math.round(manwon);
  if (value >= 10000) {
    const eok = value / 10000;
    return `${Math.round(eok * 10) / 10}억`;
  }
  return `${value.toLocaleString("ko-KR")}만`;
}

export function fmtArea(m2: number | null | undefined): string {
  if (m2 === null || m2 === undefined) return "-";
  const pyeong = Math.round((m2 / 3.3058) * 10) / 10;
  return `${Math.round(m2 * 10) / 10}㎡ (약 ${pyeong}평)`;
}

export function fmtAreaShort(m2: number): string {
  return `${Math.round(m2 * 10) / 10}㎡`;
}

export function fmtDistance(m: number | null | undefined): string {
  if (m === null || m === undefined) return "-";
  if (m < 1000) return `${Math.round(m)}m`;
  return `${Math.round(m / 100) / 10}km`;
}

export const DEAL_LABELS: Record<string, string> = {
  jeonse: "전세",
  monthly: "월세",
  sale: "매매",
};

export const BUILDING_LABELS: Record<string, string> = {
  apt: "아파트",
  officetel: "오피스텔",
  villa: "연립다세대",
  house: "단독다가구",
};

export const CATEGORY_LABELS: Record<string, string> = {
  loan: "대출",
  public_rental: "공공임대",
  subscription: "청약",
  subsidy: "월세지원",
};

export const VERDICT_LABELS: Record<string, string> = {
  eligible: "자격 충족",
  likely: "가능성 높음",
  check_needed: "확인 필요",
  ineligible: "자격 미달",
};

export const CHECK_LABELS: Record<string, string> = {
  pass: "통과",
  fail: "미통과",
  unknown: "확인 필요",
};

export function periodText(period?: {
  announcedAt?: string;
  applyStart?: string;
  applyEnd?: string;
}): string {
  if (!period) return "상시";
  if (!period.applyStart && !period.applyEnd) return `${period.announcedAt} 공고`;
  return `${period.applyStart ?? "-"} ~ ${period.applyEnd ?? "-"}`;
}
