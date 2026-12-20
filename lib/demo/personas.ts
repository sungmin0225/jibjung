import type { Conditions, Persona, Profile } from "@/lib/types";

const BASE_CONDITIONS: Conditions = {
  dealType: "jeonse",
  anchors: ["st-sindorim"],
  radiusKm: 2,
  depositMax: 15000,
  monthlyRentMax: 70,
  salePriceMax: 50000,
  rooms: "any",
  areaMin: null,
  areaMax: null,
  buildingTypes: [],
  moveInBy: "2027-03-31",
  priorities: ["station"],
};

const BASE_PROFILE: Profile = {
  birthYear: 1999,
  householdType: "single",
  marriageStatus: "single",
  marriageYear: null,
  incomeBand: { self: "band_3", combined: null },
  assetBand: "band_2",
  carValueBand: "none",
  isHomeless: true,
  homelessYears: 1,
  residenceRegion: "서울",
  workRegion: "서울",
  subscriptionAccount: "yes",
  specialFlags: [],
  applicationDate: "2026-12-31",
};

export const PERSONAS: Persona[] = [
  {
    id: "persona-a",
    label: "사회초년생 1인 가구",
    shortLabel: "사회초년생",
    summary: "27세, 입사 2년 차. 첫 전세 찾는 중이에요.",
    goal: "회사 근처 역 2km 안, 보증금 1억 5천만 원 이하 전세",
    concerns: ["전세사기가 무섭다", "내가 받을 수 있는 대출을 모르겠다", "어떤 매물이 위험한지 모르겠다"],
    sampleListingId: "demo-L-0043",
    conditions: {
      ...BASE_CONDITIONS,
      dealType: "jeonse",
      anchors: ["st-sindorim"],
      radiusKm: 2,
      depositMax: 15000,
      buildingTypes: ["officetel", "villa"],
      moveInBy: "2027-03-31",
      priorities: ["station", "avoid_low_floor"],
    },
    profile: {
      ...BASE_PROFILE,
      birthYear: 1999,
      householdType: "single",
      marriageStatus: "single",
      incomeBand: { self: "band_3", combined: null },
      assetBand: "band_2",
      carValueBand: "none",
      isHomeless: true,
      homelessYears: 2,
      residenceRegion: "서울",
      workRegion: "서울",
      subscriptionAccount: "yes",
      specialFlags: [],
    },
  },
  {
    id: "persona-b",
    label: "예비 신혼부부",
    shortLabel: "예비 신혼",
    summary: "31세, 32세 커플. 10개월 뒤 결혼, 두 직장 중간에서 찾아요.",
    goal: "두 사람 직장 역 사이, 보증금 5억 이하 전세 또는 공공임대",
    concerns: ["신혼부부 제도가 너무 많다", "혼인신고 시점에 따라 자격이 달라진다는데 정리가 안 된다"],
    sampleListingId: "demo-L-0097",
    conditions: {
      ...BASE_CONDITIONS,
      dealType: "jeonse",
      anchors: ["st-yeongdeungpo-guoffice", "st-dangsan"],
      radiusKm: 2.5,
      depositMax: 50000,
      salePriceMax: 60000,
      rooms: "2",
      buildingTypes: ["apt", "villa", "officetel"],
      moveInBy: "2027-06-30",
      priorities: ["station", "new_build"],
    },
    profile: {
      ...BASE_PROFILE,
      birthYear: 1995,
      householdType: "pre_married",
      marriageStatus: "pre",
      marriageYear: 2027,
      incomeBand: { self: "band_4", combined: "band_6" },
      assetBand: "band_4",
      carValueBand: "band_1",
      isHomeless: true,
      homelessYears: 0,
      residenceRegion: "서울",
      workRegion: "서울",
      subscriptionAccount: "yes",
      specialFlags: [],
    },
  },
  {
    id: "persona-c",
    label: "이직 전입 청년",
    shortLabel: "이직 청년",
    summary: "29세, 지방에서 서울로 이직. 3주 안에 이사해야 해요.",
    goal: "새 직장 역 3km 안, 보증금 1천만 원 이하 월세 70만 원 이하",
    concerns: ["동네 시세를 몰라 비싼지 싼지 판단이 안 된다", "월세 지원이 있는지도 모르겠다"],
    sampleListingId: "demo-L-0067",
    conditions: {
      ...BASE_CONDITIONS,
      dealType: "monthly",
      anchors: ["st-hongdae"],
      radiusKm: 3,
      depositMax: 1000,
      monthlyRentMax: 70,
      salePriceMax: 40000,
      rooms: "any",
      buildingTypes: [],
      moveInBy: "2027-01-31",
      priorities: ["station", "immediate"],
    },
    profile: {
      ...BASE_PROFILE,
      birthYear: 1997,
      householdType: "single",
      marriageStatus: "single",
      incomeBand: { self: "band_3", combined: null },
      assetBand: null,
      carValueBand: null,
      isHomeless: true,
      homelessYears: 3,
      residenceRegion: "기타",
      workRegion: "서울",
      subscriptionAccount: "unknown",
      specialFlags: [],
    },
  },
];

export function personaById(id: string | null | undefined): Persona | null {
  if (!id) return null;
  return PERSONAS.find((p) => p.id === id) ?? null;
}

export const GENERIC_SAMPLE_LISTING_ID = "demo-L-0004";

export function defaultConditions(): Conditions {
  return { ...BASE_CONDITIONS, anchors: ["st-sindorim"], buildingTypes: [] };
}

/**
 * "내 조건으로 시작" 온보딩용 중립 기본값.
 * 샘플 페르소나(사회초년생)의 기준역·예산·프로필 가정을 미리 채우지 않는다.
 */
export function neutralConditions(): Conditions {
  return {
    dealType: "jeonse",
    anchors: [],
    radiusKm: 2,
    depositMax: 0,
    monthlyRentMax: 0,
    salePriceMax: 0,
    rooms: "any",
    areaMin: null,
    areaMax: null,
    buildingTypes: [],
    moveInBy: null,
    priorities: [],
  };
}

export function defaultProfile(): Profile {
  return {
    ...BASE_PROFILE,
    birthYear: null,
    householdType: null,
    marriageStatus: null,
    marriageYear: null,
    incomeBand: { self: null, combined: null },
    assetBand: null,
    carValueBand: null,
    isHomeless: null,
    homelessYears: null,
    residenceRegion: null,
    workRegion: null,
    subscriptionAccount: "unknown",
    specialFlags: [],
    applicationDate: "2026-12-31",
  };
}
