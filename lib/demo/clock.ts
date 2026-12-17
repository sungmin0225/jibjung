/**
 * 데모 시계: 서버와 클라이언트가 같은 기준일을 쓰도록 KST 기준 날짜를 계산한다.
 * 샘플 매물의 publishedOffsetDays를 오늘 기준 상대 날짜로 풀어, 언제 접속해도 신규 매물이 보이게 한다.
 */
export function todayISO(now: Date = new Date()): string {
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

export function todayYear(now: Date = new Date()): number {
  return Number(todayISO(now).slice(0, 4));
}

export function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function daysBetween(fromISO: string, toISO: string): number {
  const a = new Date(`${fromISO}T00:00:00Z`).getTime();
  const b = new Date(`${toISO}T00:00:00Z`).getTime();
  return Math.round((b - a) / (24 * 60 * 60 * 1000));
}

/** 마감일까지 남은 일수. 지난 날짜면 음수. */
export function dDay(targetISO: string | undefined, now: Date = new Date()): number | null {
  if (!targetISO) return null;
  return daysBetween(todayISO(now), targetISO);
}

export function listingPublishedAt(offsetDays: number, now: Date = new Date()): string {
  return addDays(todayISO(now), -offsetDays);
}

export function formatKoreanDate(iso: string | null | undefined): string {
  if (!iso) return "-";
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${y}.${m}.${d}`;
}
