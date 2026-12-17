import { fmtMoney, fmtMoneyShort } from "@/lib/format";
import type { LoanEstimate, LoanParams, Profile, Program } from "@/lib/types";
import { getAgeYears } from "@/lib/rules/eligibility";

export type LoanInput = {
  deposit: number | null;
  salePrice: number | null;
  isMetro: boolean;
  seniorDebt: number;
  existingDeposit: number;
  today: string;
};

export type LoanContext = {
  profile: Profile;
  today: string;
};

export function isMetroRegion(region: string | null): boolean {
  if (!region) return true; // 모르면 수도권 기준으로 보수적으로 계산
  return ["서울", "경기", "인천"].includes(region);
}

function householdLimit(params: LoanParams, profile: Profile, input: LoanInput): number {
  const age = getAgeYears(profile, input.today) ?? 99;
  const youngSingle = age < 25 && profile.householdType === "single";
  if (youngSingle && params.maxAmountByHousehold?.youngSingleUnder25) {
    return params.maxAmountByHousehold.youngSingleUnder25;
  }
  if (params.maxAmountByRegion) {
    return input.isMetro ? params.maxAmountByRegion.metro : params.maxAmountByRegion.nonMetro;
  }
  const byHouse = params.maxAmountByHousehold;
  if (byHouse) {
    if (profile.specialFlags.includes("newborn") && byHouse.twoChild) return byHouse.twoChild;
    if (profile.specialFlags.includes("two_child") && byHouse.twoChild) return byHouse.twoChild;
    if (profile.householdType === "newlywed" && byHouse.newlywed) return byHouse.newlywed;
    if (profile.householdType === "pre_married" && byHouse.newlywed) return byHouse.newlywed;
    if (profile.specialFlags.includes("first_home") && byHouse.firstHome) return byHouse.firstHome;
    return byHouse.general;
  }
  return params.incomeMax > 0 ? 0 : 0;
}

function depositCapFor(params: LoanParams, input: LoanInput): number | null {
  const cap = params.depositCapByRegion;
  if (!cap) return null;
  return input.isMetro ? cap.metro : cap.nonMetro;
}

export function estimateRate(params: LoanParams, annualIncome: number | null): number {
  if (annualIncome === null) return params.rateTable.rows[0]?.rate ?? 0;
  const row = params.rateTable.rows.find((r) => annualIncome <= r.incomeMax);
  return row?.rate ?? params.rateTable.rows[params.rateTable.rows.length - 1]?.rate ?? 0;
}

export function estimateLoanForProgram(
  program: Program,
  profile: Profile,
  input: LoanInput,
): LoanEstimate | null {
  const params = program.loanParams;
  if (!params) return null;
  const annualIncome = incomeCeiling(profile);

  if (params.id === "didimdol" || params.id === "newborn-didimdol" || params.id === "newlywed-purchase") {
    const price = input.salePrice;
    if (price === null || price <= 0) return null;
    const limit = householdLimit(params, profile, input);
    const ltv = profile.specialFlags.includes("first_home")
      ? params.ltv.firstHome ?? params.ltv.general
      : params.ltv.general;
    const appraised = price;
    const deduction = input.seniorDebt + input.existingDeposit;
    const ltvCap = Math.max(0, Math.round(appraised * ltv) - deduction);
    const priceCap = price;
    const upper = Math.max(0, Math.min(limit, priceCap, ltvCap));
    const estMin = Math.round(upper * 0.8);
    const ownFundsMin = Math.max(0, price - upper);
    const ownFundsMax = Math.max(0, price - estMin);
    return {
      productId: program.id,
      title: program.title,
      estMin,
      estMax: upper,
      ownFundsMin,
      ownFundsMax,
      formula: `min(호당 한도 ${fmtMoney(limit)}, 매매가 ${fmtMoneyShort(price)}, 평가액 x LTV ${Math.round(ltv * 100)}% ${fmtMoneyShort(ltvCap)}) = ${fmtMoney(upper)}`,
      caveat: `DTI ${Math.round((params.dti ?? 0) * 100)}%와 기존 부채, 신용도에 따라 줄어들 수 있습니다. ${
        params.caveats[0] ?? ""
      }`,
      rateText: `${estimateRate(params, annualIncome).toFixed(2)}% 부터 (${params.rateRange})`,
    };
  }

  const deposit = input.deposit;
  if (deposit === null || deposit <= 0) return null;
  const cap = depositCapFor(params, input);
  const limit = householdLimit(params, profile, input);
  const ltv = params.ltv.general;
  const ltvCap = Math.floor(deposit * ltv);
  const base = Math.min(limit, ltvCap, cap ?? Number.MAX_SAFE_INTEGER);
  const upper = Math.max(0, Math.min(base, deposit));
  const estMin = Math.round(upper * 0.7);
  const ownFundsMin = Math.max(0, deposit - upper);
  const ownFundsMax = Math.max(0, deposit - estMin);
  return {
    productId: program.id,
    title: program.title,
    estMin,
    estMax: upper,
    ownFundsMin,
    ownFundsMax,
    formula: `min(호당 한도 ${fmtMoney(limit)}, 보증금 x 대출비율 ${Math.round(ltv * 100)}% ${fmtMoneyShort(ltvCap)}${
      cap ? `, 보증금 상한 ${fmtMoneyShort(cap)}` : ""
    }) = ${fmtMoney(upper)}`,
    caveat: `보증기관(HF, HUG) 심사와 개인 신용도에 따라 한도가 달라질 수 있습니다. ${params.caveats[0] ?? ""}`,
    rateText: `${estimateRate(params, annualIncome).toFixed(2)}% 부터 (${params.rateRange})`,
  };
}

export function incomeCeiling(profile: Profile): number | null {
  const code = profile.incomeBand.combined ?? profile.incomeBand.self;
  if (!code) return null;
  const table: Record<string, number> = {
    band_1: 2000,
    band_2: 3000,
    band_3: 4000,
    band_4: 5000,
    band_5: 6000,
    band_6: 7500,
    band_7: 8500,
    band_8: 10000,
    band_9: 99999,
  };
  return table[code] ?? null;
}

export function estimateLoansForProfile(
  programs: Program[],
  profile: Profile,
  input: LoanInput,
): LoanEstimate[] {
  return programs
    .filter((p) => p.kind === "product" && p.loanParams)
    .map((p) => estimateLoanForProgram(p, profile, input))
    .filter((e): e is LoanEstimate => e !== null)
    .sort((a, b) => b.estMax - a.estMax);
}
