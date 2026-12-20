import type { BriefingAction } from "@/lib/types";

export type CachedBriefing = {
  greeting: string;
  actions: BriefingAction[];
  mode: "llm" | "rules";
};

/** 같은 조건·후보의 홈 브리핑을 세션 동안 재사용하기 위한 키 */
export function briefingCacheKey(payload: unknown): string {
  const text = JSON.stringify(payload);
  let hash = 5381;
  for (let index = 0; index < text.length; index += 1) {
    hash = ((hash << 5) + hash + text.charCodeAt(index)) | 0;
  }
  return `jibjung-briefing-v1:${(hash >>> 0).toString(36)}:${text.length}`;
}

export function readBriefingCache(key: string): CachedBriefing | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedBriefing>;
    if (!parsed || typeof parsed.greeting !== "string" || !Array.isArray(parsed.actions)) return null;
    if (parsed.mode !== "llm") return null;
    return { greeting: parsed.greeting, actions: parsed.actions as BriefingAction[], mode: "llm" };
  } catch {
    return null;
  }
}

export function writeBriefingCache(key: string, value: CachedBriefing): void {
  if (typeof window === "undefined") return;
  if (value.mode !== "llm") return;
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장 공간을 쓸 수 없으면 캐시 없이 동작한다.
  }
}
