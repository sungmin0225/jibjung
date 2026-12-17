export type AIMode = "llm" | "rules";

export type AITask = "program_brief" | "listing_analysis" | "next_actions";

export type GenerateJSONParams<T> = {
  task: AITask;
  system: string;
  user: string;
  schema: Record<string, unknown>;
  validate: (raw: unknown) => T;
  maxOutputTokens: number;
  temperature?: number;
  timeoutMs?: number;
};

export type LLMProvider = {
  name: string;
  isAvailable: () => boolean;
  generateJSON: <T>(params: GenerateJSONParams<T>) => Promise<T>;
};
