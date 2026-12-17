import { geminiProvider } from "@/lib/ai/providers/gemini";
import type { AIMode, GenerateJSONParams, LLMProvider } from "@/lib/ai/types";

const registry: Record<string, LLMProvider> = {
  gemini: geminiProvider,
};

const mockProvider: LLMProvider = {
  name: "mock",
  isAvailable: () => false,
  generateJSON: async () => {
    throw new Error("mock_provider");
  },
};

export function getProvider(): LLMProvider {
  const name = process.env.LLM_PROVIDER ?? "gemini";
  const provider = registry[name];
  return provider?.isAvailable() ? provider : mockProvider;
}

export function currentMode(): AIMode {
  return getProvider().isAvailable() ? "llm" : "rules";
}

/** 하루 LLM 호출 상한 (무료 티어 보호). 서버 메모리 기준 best-effort. */
const daily = { date: "", count: 0 };

function dailyLimit(): number {
  const value = Number(process.env.AI_DAILY_LIMIT ?? "200");
  return Number.isFinite(value) && value > 0 ? value : 200;
}

function consumeDailyBudget(): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (daily.date !== today) {
    daily.date = today;
    daily.count = 0;
  }
  if (daily.count >= dailyLimit()) return false;
  daily.count += 1;
  return true;
}

export function classifyError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (message.includes("no_key")) return "no_key";
  if (message.includes("timeout")) return "timeout";
  if (message.includes("429") || message.includes("RESOURCE_EXHAUSTED")) return "rate_limited";
  if (message.includes("invalid_json")) return "invalid_json";
  return "error";
}

export async function runWithFallback<T>(
  llmCall: () => Promise<T>,
  rulesFallback: () => T,
): Promise<{ data: T; mode: AIMode; reason?: string }> {
  const provider = getProvider();
  if (!provider.isAvailable()) return { data: rulesFallback(), mode: "rules", reason: "no_key" };
  if (!consumeDailyBudget()) return { data: rulesFallback(), mode: "rules", reason: "daily_limit" };
  try {
    const data = await llmCall();
    return { data, mode: "llm" };
  } catch (error) {
    return { data: rulesFallback(), mode: "rules", reason: classifyError(error) };
  }
}

export async function generateStructured<T>(params: GenerateJSONParams<T>): Promise<T> {
  return getProvider().generateJSON(params);
}

export type { AIMode };
