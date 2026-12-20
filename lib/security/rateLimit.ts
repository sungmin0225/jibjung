type Bucket = { minute: number[]; day: string; dayCount: number };

const buckets = new Map<string, Bucket>();

const PER_MINUTE = 15;
const PER_DAY = 100;

export type RateLimitResult = { ok: true } | { ok: false; reason: string };

/** 서버 메모리 기반 간이 레이트 리밋 (서버리스 인스턴스마다 별도). */
export function checkRateLimit(key: string, now: number = Date.now()): RateLimitResult {
  const today = new Date(now).toISOString().slice(0, 10);
  const bucket = buckets.get(key) ?? { minute: [], day: today, dayCount: 0 };
  bucket.minute = bucket.minute.filter((t) => now - t < 60_000);
  if (bucket.day !== today) {
    bucket.day = today;
    bucket.dayCount = 0;
  }
  if (bucket.minute.length >= PER_MINUTE) {
    buckets.set(key, bucket);
    return { ok: false, reason: "per_minute" };
  }
  if (bucket.dayCount >= PER_DAY) {
    buckets.set(key, bucket);
    return { ok: false, reason: "per_day" };
  }
  bucket.minute.push(now);
  bucket.dayCount += 1;
  buckets.set(key, bucket);
  if (buckets.size > 2000) {
    // 오래된 키 정리
    const keys = [...buckets.keys()].slice(0, 500);
    for (const k of keys) buckets.delete(k);
  }
  return { ok: true };
}

export function clientKey(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() ?? "unknown";
  return headers.get("x-real-ip") ?? "unknown";
}
