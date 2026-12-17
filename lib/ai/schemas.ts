import { z } from "zod";

export const briefingSchema = z.object({
  greeting: z.string().min(1).max(60),
  actions: z
    .array(
      z.object({
        candidateId: z.string().min(1),
        title: z.string().min(1).max(40),
        reason: z.string().min(1).max(100),
        cta: z.string().min(1).max(16),
      }),
    )
    .min(1)
    .max(3),
});

export type BriefingOut = z.infer<typeof briefingSchema>;

export const programBriefSchema = z.object({
  overallSummary: z.string().max(200),
  items: z
    .array(
      z.object({
        programId: z.string(),
        headline: z.string().max(60),
        summary3: z.array(z.string().max(80)).length(3),
        whyFit: z.string().max(160),
        toConfirm: z.array(z.object({ item: z.string(), howToCheck: z.string() })),
        evidence: z.array(z.object({ clauseId: z.string(), quote: z.string().max(120) })),
      }),
    )
    .max(5),
});

export type ProgramBriefOut = z.infer<typeof programBriefSchema>;

export const listingAnalysisSchema = z.object({
  oneLine: z.string().max(80),
  fit: z.object({ explanation: z.string().max(240) }),
  loan: z
    .array(z.object({ productId: z.string(), explanation: z.string().max(200), caveat: z.string().max(160) }))
    .max(5),
  risks: z.array(
    z.object({
      riskId: z.string(),
      level: z.enum(["high", "medium", "low"]),
      status: z.enum(["confirmed", "inferred", "unknown"]),
      title: z.string().max(40),
      why: z.string().max(200),
      howToCheck: z.string().max(200),
      evidence: z.array(z.object({ ref: z.string(), quote: z.string().max(120) })),
    }),
  ),
  questions: z.array(z.object({ q: z.string(), why: z.string() })).min(5).max(10),
  unknowns: z.array(z.string()),
});

export type ListingAnalysisOut = z.infer<typeof listingAnalysisSchema>;

/** Gemini structured output용 최소 JSON Schema (길이/개수는 zod로 다시 검증한다) */
export const JSON_SCHEMAS = {
  next_actions: {
    type: "object",
    required: ["greeting", "actions"],
    properties: {
      greeting: { type: "string" },
      actions: {
        type: "array",
        maxItems: 3,
        items: {
          type: "object",
          required: ["candidateId", "title", "reason", "cta"],
          properties: {
            candidateId: { type: "string" },
            title: { type: "string" },
            reason: { type: "string" },
            cta: { type: "string" },
          },
        },
      },
    },
  },
  program_brief: {
    type: "object",
    required: ["overallSummary", "items"],
    properties: {
      overallSummary: { type: "string" },
      items: {
        type: "array",
        maxItems: 5,
        items: {
          type: "object",
          required: ["programId", "headline", "summary3", "whyFit", "toConfirm", "evidence"],
          properties: {
            programId: { type: "string" },
            headline: { type: "string" },
            summary3: { type: "array", minItems: 3, maxItems: 3, items: { type: "string" } },
            whyFit: { type: "string" },
            toConfirm: {
              type: "array",
              items: {
                type: "object",
                required: ["item", "howToCheck"],
                properties: { item: { type: "string" }, howToCheck: { type: "string" } },
              },
            },
            evidence: {
              type: "array",
              items: {
                type: "object",
                required: ["clauseId", "quote"],
                properties: { clauseId: { type: "string" }, quote: { type: "string" } },
              },
            },
          },
        },
      },
    },
  },
  listing_analysis: {
    type: "object",
    required: ["oneLine", "fit", "loan", "risks", "questions", "unknowns"],
    properties: {
      oneLine: { type: "string" },
      fit: {
        type: "object",
        required: ["explanation"],
        properties: { explanation: { type: "string" } },
      },
      loan: {
        type: "array",
        items: {
          type: "object",
          required: ["productId", "explanation", "caveat"],
          properties: {
            productId: { type: "string" },
            explanation: { type: "string" },
            caveat: { type: "string" },
          },
        },
      },
      risks: {
        type: "array",
        items: {
          type: "object",
          required: ["riskId", "level", "status", "title", "why", "howToCheck", "evidence"],
          properties: {
            riskId: { type: "string" },
            level: { type: "string", enum: ["high", "medium", "low"] },
            status: { type: "string", enum: ["confirmed", "inferred", "unknown"] },
            title: { type: "string" },
            why: { type: "string" },
            howToCheck: { type: "string" },
            evidence: {
              type: "array",
              items: {
                type: "object",
                required: ["ref", "quote"],
                properties: { ref: { type: "string" }, quote: { type: "string" } },
              },
            },
          },
        },
      },
      questions: {
        type: "array",
        minItems: 5,
        maxItems: 10,
        items: {
          type: "object",
          required: ["q", "why"],
          properties: { q: { type: "string" }, why: { type: "string" } },
        },
      },
      unknowns: { type: "array", items: { type: "string" } },
    },
  },
} as const;
