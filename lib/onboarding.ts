import { defaultProfile, neutralConditions } from "@/lib/demo/personas";
import type { Conditions, PersonaId, Profile } from "@/lib/types";

export type OnboardingInitialState = {
  conditions: Conditions;
  profile: Profile;
  /** 이전에 사용자가 직접 입력해 저장한 조건을 불러왔는지 */
  loadedFromStored: boolean;
};

/**
 * 온보딩 초기값을 정한다.
 * 샘플 페르소나 상태(persona-a 등)는 데모 값이므로 "내 조건으로 시작"에는 절대 미리 채우지 않는다.
 * 사용자가 직접 입력해 저장한 커스텀 조건(기준역이 있는 상태)만 불러온다.
 */
export function onboardingInitialState(
  personaId: PersonaId,
  conditions: Conditions,
  profile: Profile,
): OnboardingInitialState {
  if (personaId === "custom" && conditions.anchors.length > 0) {
    return { conditions, profile, loadedFromStored: true };
  }
  return { conditions: neutralConditions(), profile: defaultProfile(), loadedFromStored: false };
}

export function initialBudgetInput(conditions: Conditions): string {
  const value = conditions.dealType === "sale" ? conditions.salePriceMax : conditions.depositMax;
  return value > 0 ? String(value) : "";
}

export function initialRentInput(conditions: Conditions): string {
  return conditions.monthlyRentMax > 0 ? String(conditions.monthlyRentMax) : "";
}
