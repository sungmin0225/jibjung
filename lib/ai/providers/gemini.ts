import { GoogleGenAI } from "@google/genai";
import type { GenerateJSONParams, LLMProvider } from "@/lib/ai/types";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export const geminiProvider: LLMProvider = {
  name: "gemini",
  isAvailable: () => Boolean(process.env.GEMINI_API_KEY),
  generateJSON: async <T,>(params: GenerateJSONParams<T>): Promise<T> => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("no_key");
    const ai = new GoogleGenAI({ apiKey });
    const model = process.env.GEMINI_MODEL ?? DEFAULT_MODEL;

    const call = async (): Promise<string> => {
      const response = await ai.models.generateContent({
        model,
        contents: params.user,
        config: {
          systemInstruction: params.system,
          responseMimeType: "application/json",
          responseJsonSchema: params.schema,
          temperature: params.temperature ?? 0.2,
          maxOutputTokens: params.maxOutputTokens,
        },
      });
      return response.text ?? "";
    };

    const raw = await withTimeout(call(), params.timeoutMs ?? 8000);
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error("invalid_json");
    }
    return params.validate(parsed);
  },
};
