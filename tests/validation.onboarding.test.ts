import { describe, expect, it } from "vitest";
import {
  MONEY_LIMITS,
  maxBirthYear,
  maxMarriageYear,
  parseNumberInput,
  validateBirthYear,
  validateMarriageYear,
  validateMoney,
} from "@/lib/validation";
import { defaultProfile, neutralConditions, PERSONAS } from "@/lib/demo/personas";
import { initialBudgetInput, initialRentInput, onboardingInitialState } from "@/lib/onboarding";
import { briefingCacheKey } from "@/lib/briefingCache";
import { checkRateLimit } from "@/lib/security/rateLimit";

describe("숫자 입력 검증", () => {
  it("보증금은 0보다 크고 상한 이하인 정수만 허용한다", () => {
    expect(validateMoney("deposit", -500)).not.toBeNull();
    expect(validateMoney("deposit", 0)).not.toBeNull();
    expect(validateMoney("deposit", 15000.5)).not.toBeNull();
    expect(validateMoney("deposit", 99_999_999)).not.toBeNull();
    expect(validateMoney("deposit", 15000)).toBeNull();
    expect(validateMoney("deposit", MONEY_LIMITS.deposit)).toBeNull();
    expect(validateMoney("deposit", MONEY_LIMITS.deposit + 1)).not.toBeNull();
  });

  it("월세와 매매가 상한도 같은 규칙으로 검증한다", () => {
    expect(validateMoney("monthlyRent", -1)).not.toBeNull();
    expect(validateMoney("monthlyRent", 70)).toBeNull();
    expect(validateMoney("monthlyRent", MONEY_LIMITS.monthlyRent + 1)).not.toBeNull();
    expect(validateMoney("salePrice", 50_000)).toBeNull();
    expect(validateMoney("salePrice", MONEY_LIMITS.salePrice + 1)).not.toBeNull();
  });

  it("빈 값은 필수 여부에 따라 처리한다", () => {
    expect(validateMoney("deposit", null)).not.toBeNull();
    expect(validateMoney("monthlyRent", null, { required: false })).toBeNull();
    expect(validateMoney("monthlyRent", null, { required: true })).not.toBeNull();
  });

  it("출생연도는 1930년부터 올해-15년 사이만 허용하고 빈 값은 모름으로 둔다", () => {
    expect(validateBirthYear(1800, 2026)).not.toBeNull();
    expect(validateBirthYear(1992, 2026)).toBeNull();
    expect(validateBirthYear(1930, 2026)).toBeNull();
    expect(validateBirthYear(2011, 2026)).toBeNull();
    expect(validateBirthYear(2012, 2026)).not.toBeNull();
    expect(validateBirthYear(null, 2026)).toBeNull();
    expect(maxBirthYear(2026)).toBe(2011);
  });

  it("혼인 연도는 1950년부터 올해+9년 사이만 허용한다", () => {
    expect(validateMarriageYear(1949, 2026)).not.toBeNull();
    expect(validateMarriageYear(2027, 2026)).toBeNull();
    expect(validateMarriageYear(2035, 2026)).toBeNull();
    expect(validateMarriageYear(2036, 2026)).not.toBeNull();
    expect(validateMarriageYear(null, 2026)).toBeNull();
    expect(maxMarriageYear(2026)).toBe(2035);
  });

  it("입력 문자열은 빈 값과 숫자가 아닌 값을 null로 본다", () => {
    expect(parseNumberInput("")).toBeNull();
    expect(parseNumberInput("  ")).toBeNull();
    expect(parseNumberInput("abc")).toBeNull();
    expect(parseNumberInput("-500")).toBe(-500);
    expect(parseNumberInput("15000")).toBe(15000);
  });
});

describe("온보딩 중립 기본값", () => {
  it("중립 조건은 기준역과 예산이 비어 있고 샘플 페르소나 값이 섞이지 않는다", () => {
    const neutral = neutralConditions();
    expect(neutral.anchors).toEqual([]);
    expect(neutral.depositMax).toBe(0);
    expect(neutral.monthlyRentMax).toBe(0);
    expect(neutral.salePriceMax).toBe(0);
    expect(neutral.priorities).toEqual([]);
    expect(neutral.moveInBy).toBeNull();
    expect(neutral.buildingTypes).toEqual([]);
    expect(neutral).not.toEqual(PERSONAS[0]!.conditions);

    // 반환된 배열을 바꿔도 새 중립 조건에는 영향이 없어야 한다.
    neutral.anchors.push("st-sindorim");
    neutral.buildingTypes.push("villa");
    expect(neutralConditions().anchors).toEqual([]);
    expect(neutralConditions().buildingTypes).toEqual([]);
  });

  it("기본 프로필은 모두 모름이다", () => {
    const profile = defaultProfile();
    expect(profile.birthYear).toBeNull();
    expect(profile.householdType).toBeNull();
    expect(profile.marriageStatus).toBeNull();
    expect(profile.marriageYear).toBeNull();
    expect(profile.incomeBand).toEqual({ self: null, combined: null });
    expect(profile.assetBand).toBeNull();
    expect(profile.carValueBand).toBeNull();
    expect(profile.isHomeless).toBeNull();
    expect(profile.residenceRegion).toBeNull();
    expect(profile.workRegion).toBeNull();
    expect(profile.subscriptionAccount).toBe("unknown");
    expect(profile.specialFlags).toEqual([]);
  });

  it("샘플 페르소나 상태에서는 중립으로 시작한다", () => {
    const personaA = PERSONAS[0]!;
    for (const personaId of ["persona-a", "persona-b", "persona-c"] as const) {
      const initial = onboardingInitialState(personaId, personaA.conditions, personaA.profile);
      expect(initial.loadedFromStored).toBe(false);
      expect(initial.conditions.anchors).toEqual([]);
      expect(initial.conditions.depositMax).toBe(0);
      expect(initial.profile.birthYear).toBeNull();
    }
  });

  it("사용자가 직접 입력해 저장한 조건은 불러온다", () => {
    const customConditions = { ...neutralConditions(), anchors: ["st-sindorim"], depositMax: 15000 };
    const customProfile = { ...defaultProfile(), birthYear: 1992 };
    const initial = onboardingInitialState("custom", customConditions, customProfile);
    expect(initial.loadedFromStored).toBe(true);
    expect(initial.conditions.anchors).toEqual(["st-sindorim"]);
    expect(initial.conditions.depositMax).toBe(15000);
    expect(initial.profile.birthYear).toBe(1992);
  });

  it("기준역이 없는 리셋 상태는 불러온 것으로 표시하지 않는다", () => {
    const initial = onboardingInitialState("custom", neutralConditions(), defaultProfile());
    expect(initial.loadedFromStored).toBe(false);
  });

  it("금액 입력 초기 문자열은 0을 빈 값으로 본다", () => {
    expect(initialBudgetInput(neutralConditions())).toBe("");
    expect(initialRentInput(neutralConditions())).toBe("");
    const filled = { ...neutralConditions(), depositMax: 15000, monthlyRentMax: 70, salePriceMax: 50000 };
    expect(initialBudgetInput(filled)).toBe("15000");
    expect(initialRentInput(filled)).toBe("70");
    expect(initialBudgetInput({ ...filled, dealType: "sale" })).toBe("50000");
  });
});

describe("브리핑 캐시 키와 레이트리밋", () => {
  it("같은 요청은 같은 키이고 조건이 다르면 키가 달라진다", () => {
    const payload = { personaLabel: "사회초년생", conditionsSummary: "신도림역 반경 2km", candidates: [] };
    expect(briefingCacheKey(payload)).toBe(briefingCacheKey({ ...payload, candidates: [] }));
    expect(briefingCacheKey(payload)).not.toBe(briefingCacheKey({ ...payload, personaLabel: "예비 신혼" }));
    expect(briefingCacheKey(payload)).not.toBe(
      briefingCacheKey({ ...payload, conditionsSummary: "신도림역 반경 3km" }),
    );
  });

  it("AI 브리핑 분당 한도는 15회로 완화됐다", () => {
    const key = `test-briefing-${Date.now()}-${Math.random()}`;
    const base = 1_000_000;
    for (let index = 0; index < 15; index += 1) {
      expect(checkRateLimit(key, base + index).ok).toBe(true);
    }
    expect(checkRateLimit(key, base + 20)).toEqual({ ok: false, reason: "per_minute" });
  });
});
