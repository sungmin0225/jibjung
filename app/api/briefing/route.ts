import { NextResponse } from "next/server";
import { generateStructured, runWithFallback } from "@/lib/ai";
import { NEXT_ACTIONS_SYSTEM } from "@/lib/ai/prompts";
import { JSON_SCHEMAS, briefingSchema } from "@/lib/ai/schemas";
import { soften } from "@/lib/ai/guard";
import { briefingRequestSchema } from "@/lib/schemas/app";
import { checkRateLimit, clientKey } from "@/lib/security/rateLimit";
import type { BriefingAction, BriefingResult } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request: Request) {
  const limit = checkRateLimit(`briefing:${clientKey(request.headers)}`);
  if (!limit.ok) {
    return NextResponse.json({ ok: false, reason: "rate_limited" }, { status: 429 });
  }
  const parsed = briefingRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, reason: "invalid_request" }, { status: 400 });
  }
  const input = parsed.data;

  const rulesFallback = (): BriefingResult => {
    const picked = input.candidates.slice(0, 3);
    return {
      greeting: "오늘의 집중 브리핑이에요.",
      actions: picked.map((c) => ({
        candidateId: c.candidateId,
        title: c.title,
        reason: c.reason,
        cta: c.cta,
        deepLink: c.deepLink,
        type: c.type as BriefingAction["type"],
      })),
      mode: "rules",
      consideredCount: input.candidates.length,
    };
  };

  const result = await runWithFallback(
    async () => {
      const out = await generateStructured({
        task: "next_actions",
        system: NEXT_ACTIONS_SYSTEM,
        user: JSON.stringify(input),
        schema: JSON_SCHEMAS.next_actions as unknown as Record<string, unknown>,
        validate: (raw) => briefingSchema.parse(raw),
        maxOutputTokens: 600,
      });
      const actions: BriefingAction[] = [];
      for (const item of out.actions) {
        const candidate = input.candidates.find((c) => c.candidateId === item.candidateId);
        if (!candidate) continue;
        actions.push({
          candidateId: candidate.candidateId,
          title: soften(item.title) || candidate.title,
          reason: soften(item.reason) || candidate.reason,
          cta: soften(item.cta) || candidate.cta,
          deepLink: candidate.deepLink,
          type: candidate.type as BriefingAction["type"],
        });
      }
      if (actions.length === 0) return rulesFallback();
      return {
        greeting: soften(out.greeting) || "오늘의 집중 브리핑이에요.",
        actions,
        mode: "llm" as const,
        consideredCount: input.candidates.length,
      };
    },
    rulesFallback,
  );

  return NextResponse.json({ ok: true, ...result.data, mode: result.mode, reason: result.reason });
}
