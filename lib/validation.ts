/** 입력값이 비정상 숫자(음수, 과대, 1800년생 등)일 때 저장·판정으로 흘러가지 않도록 검증한다. */

export const MONEY_LIMITS = {
  deposit: 200_000,
  monthlyRent: 2_000,
  salePrice: 500_000,
} as const;

export type MoneyField = keyof typeof MONEY_LIMITS;

const MONEY_MESSAGES: Record<
  MoneyField,
  { empty: string; integer: string; positive: string; limit: string }
> = {
  deposit: {
    empty: "보증금을 입력해 주세요.",
    integer: "보증금은 만 원 단위 정수로 입력해 주세요.",
    positive: "보증금은 0보다 큰 금액이어야 합니다.",
    limit: "보증금은 20억 원(200,000만 원) 이하로 입력해 주세요.",
  },
  monthlyRent: {
    empty: "월세를 입력해 주세요.",
    integer: "월세는 만 원 단위 정수로 입력해 주세요.",
    positive: "월세는 0보다 큰 금액이어야 합니다.",
    limit: "월세는 2,000만 원 이하로 입력해 주세요.",
  },
  salePrice: {
    empty: "매매가를 입력해 주세요.",
    integer: "매매가는 만 원 단위 정수로 입력해 주세요.",
    positive: "매매가는 0보다 큰 금액이어야 합니다.",
    limit: "매매가는 50억 원(500,000만 원) 이하로 입력해 주세요.",
  },
};

export const BIRTH_YEAR_MIN = 1930;
export const MARRIAGE_YEAR_MIN = 1950;

/** 입력 문자열을 숫자로 바꾼다. 비어 있거나 숫자가 아니면 null. */
export function parseNumberInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}

export function maxBirthYear(nowYear: number = new Date().getFullYear()): number {
  // 만 15세 이상만 입력할 수 있다.
  return nowYear - 15;
}

export function maxMarriageYear(nowYear: number = new Date().getFullYear()): number {
  return nowYear + 9;
}

export function validateMoney(
  field: MoneyField,
  value: number | null,
  options: { required?: boolean } = {},
): string | null {
  const { required = true } = options;
  const messages = MONEY_MESSAGES[field];
  if (value === null) return required ? messages.empty : null;
  if (!Number.isFinite(value) || !Number.isInteger(value)) return messages.integer;
  if (value <= 0) return messages.positive;
  if (value > MONEY_LIMITS[field]) return messages.limit;
  return null;
}

export function validateBirthYear(
  value: number | null,
  nowYear: number = new Date().getFullYear(),
): string | null {
  if (value === null) return null;
  const max = maxBirthYear(nowYear);
  if (!Number.isFinite(value) || !Number.isInteger(value) || value < BIRTH_YEAR_MIN || value > max) {
    return `출생연도는 ${BIRTH_YEAR_MIN}년부터 ${max}년 사이로 입력해 주세요.`;
  }
  return null;
}

export function validateMarriageYear(
  value: number | null,
  nowYear: number = new Date().getFullYear(),
): string | null {
  if (value === null) return null;
  const max = maxMarriageYear(nowYear);
  if (!Number.isFinite(value) || !Number.isInteger(value) || value < MARRIAGE_YEAR_MIN || value > max) {
    return `혼인 연도는 ${MARRIAGE_YEAR_MIN}년부터 ${max}년 사이로 입력해 주세요.`;
  }
  return null;
}
