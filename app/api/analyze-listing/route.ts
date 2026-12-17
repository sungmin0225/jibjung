import { NextResponse } from "next/server";
import { generateStructured, runWithFallback } from "@/lib/ai";
import { mergeListingAnalysis } from "@/lib/ai/merge";
import { LISTING_ANALYSIS_SYSTEM } from "@/lib/ai/prompts";
import { JSON_SCHEMAS, listingAnalysisSchema } from "@/lib/ai/schemas";
import { runRulesAnalysis } from "@/lib/analyze/run";
import { MARKET_STATS, PROGRAMS, STATIONS } from "@/lib/data/server";
import { analysisRequestSchema } from "@/lib/schemas/app";
import { checkRateLimit, clientKey } from "@/lib/security/rateLimit";
import { fmtMoney } from "@/lib/format";
import type { MarketStat } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request: Request) {
  const limit = checkRateLimit(`analyze:${clientKey(request.headers)}`);
  if (!limit.ok) {
    return NextResponse.json({ ok: false, reason: "rate_limited" }, { status: 429 });
  }

  const parsed = analysisRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, reason: "invalid_request", issues: parsed.error.issues.slice(0, 3) }, { status: 400 });
  }
  const { extracted, conditions, profile, source } = parsed.data;
  const today = new Date().toISOString().slice(0, 10);

  const stat: MarketStat | undefined = MARKET_STATS.find(
    (s) =>
      s.stationId === conditions.anchors[0] &&
      s.dealType === (extracted.dealType ?? conditions.dealType) &&
      s.buildingType === (extracted.buildingType ?? "officetel"),
  );

  const rules = runRulesAnalysis({
    extracted,
    rawText: source.rawText ?? "",
    conditions,
    profile,
    programs: PROGRAMS,
    stations: STATIONS,
    marketStats: stat ? { medianDeposit: stat.medianDeposit, asOf: stat.asOf, sampleCount: stat.sampleCount } : null,
    today,
  });

  const promptInput = {
    source,
    extracted,
    context: {
      conditions,
      profile: {
        ageYears: profile.birthYear ? Number(today.slice(0, 4)) - profile.birthYear : null,
        householdType: profile.householdType,
        incomeBand: profile.incomeBand,
        assetBand: profile.assetBand,
        isHomeless: profile.isHomeless,
        residenceRegion: profile.residenceRegion,
        dealType: conditions.dealType,
      },
      marketStats: stat ?? null,
    },
    rules: {
      fitScore: rules.fit.score,
      fitReasons: rules.fit.chips,
      loanEstimates: rules.loan.map((l) => ({
        productId: l.productId,
        estMin: l.estMin,
        estMax: l.estMax,
        ownFundsMin: l.ownFundsMin,
        ownFundsMax: l.ownFundsMax,
        formula: l.formula,
        rateText: l.rateText,
      })),
      riskFlags: rules.risks.map((r) => ({ riskId: r.id, level: r.level, status: r.status, trigger: r.title })),
    },
    fitSummary: `적합도 ${rules.fit.score}점. 예상 대출 ${rules.loan.length > 0 ? fmtMoney(rules.loan[0]?.estMax ?? 0) : "해당 없음"}.`,
  };

  const result = await runWithFallback(
    async () => {
      const out = await generateStructured({
        task: "listing_analysis",
        system: LISTING_ANALYSIS_SYSTEM,
        user: JSON.stringify(promptInput),
        schema: JSON_SCHEMAS.listing_analysis as unknown as Record<string, unknown>,
        validate: (raw) => listingAnalysisSchema.parse(raw),
        maxOutputTokens: 1500,
      });
      return mergeListingAnalysis(rules, out, extracted);
    },
    () => rules,
  );

  return NextResponse.json({ ok: true, mode: result.mode, reason: result.reason, result: result.data });
}
