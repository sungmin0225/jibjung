import { NextResponse } from "next/server";
import { generateStructured, runWithFallback } from "@/lib/ai";
import { mergeProgramBrief } from "@/lib/ai/merge";
import { PROGRAM_BRIEF_SYSTEM } from "@/lib/ai/prompts";
import { JSON_SCHEMAS, programBriefSchema } from "@/lib/ai/schemas";
import { PROGRAMS } from "@/lib/data/server";
import { matchProgram, sortMatches } from "@/lib/rules/eligibility";
import { programBriefRequestSchema } from "@/lib/schemas/app";
import { checkRateLimit, clientKey } from "@/lib/security/rateLimit";
import type { CheckContext } from "@/lib/rules/eligibility";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request: Request) {
  const limit = checkRateLimit(`programs:${clientKey(request.headers)}`);
  if (!limit.ok) {
    return NextResponse.json({ ok: false, reason: "rate_limited" }, { status: 429 });
  }
  const parsed = programBriefRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, reason: "invalid_request" }, { status: 400 });
  }
  const { programIds, profile, conditions } = parsed.data;
  const today = new Date().toISOString().slice(0, 10);
  const ctx: CheckContext = {
    targetDeposit: conditions.dealType === "sale" ? null : conditions.depositMax,
    targetMonthlyRent: conditions.dealType === "monthly" ? conditions.monthlyRentMax : null,
    targetPrice: conditions.dealType === "sale" ? conditions.salePriceMax : null,
    dealType: conditions.dealType,
    today,
  };

  const matches = sortMatches(
    PROGRAMS.filter((p) => programIds.includes(p.id)).map((p) => matchProgram(p, profile, ctx)),
  ).slice(0, 5);

  const rulesFallback = () => mergeProgramBrief(matches, null);

  const result = await runWithFallback(
    async () => {
      const out = await generateStructured({
        task: "program_brief",
        system: PROGRAM_BRIEF_SYSTEM,
        user: JSON.stringify({
          profile: {
            ageYears: profile.birthYear ? Number(today.slice(0, 4)) - profile.birthYear : null,
            householdType: profile.householdType,
            marriageStatus: profile.marriageStatus,
            incomeBand: profile.incomeBand,
            assetBand: profile.assetBand,
            isHomeless: profile.isHomeless,
            residenceRegion: profile.residenceRegion,
            dealType: conditions.dealType,
          },
          programs: matches.map((m) => ({
            id: m.program.id,
            title: m.program.title,
            category: m.program.category,
            agency: m.program.agency,
            period: m.program.period ?? { announcedAt: "상시" },
            clauses: m.program.clauses,
            ruleResult: {
              verdict: m.verdict,
              score: m.score,
              checks: m.checks.map((c) => ({
                conditionId: c.conditionId,
                label: c.label,
                result: c.result,
                clauseId: c.clauseId,
              })),
            },
          })),
        }),
        schema: JSON_SCHEMAS.program_brief as unknown as Record<string, unknown>,
        validate: (raw) => programBriefSchema.parse(raw),
        maxOutputTokens: 800,
      });
      return mergeProgramBrief(matches, out);
    },
    rulesFallback,
  );

  return NextResponse.json({ ok: true, mode: result.mode, reason: result.reason, ...result.data });
}
