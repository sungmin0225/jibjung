import { filterEvidence, soften } from "@/lib/ai/guard";
import type { ListingAnalysisOut, ProgramBriefOut } from "@/lib/ai/schemas";
import type { AnalysisResult, ExtractedListing, RiskFlag } from "@/lib/types";
import { templateProgramBrief, type ProgramBriefItem } from "@/lib/rules/programBrief";
import type { ProgramMatch } from "@/lib/types";

export function allowedEvidenceRefs(extracted: ExtractedListing): Set<string> {
  const refs = new Set<string>([
    "extracted.dealType",
    "extracted.deposit",
    "extracted.monthlyRent",
    "extracted.salePrice",
    "extracted.areaM2",
    "extracted.floor",
    "extracted.buildingType",
    "extracted.maintenanceFee",
    "extracted.moveInDate",
    "extracted.address",
    "userKnown.marketSalePrice",
    "userKnown.seniorDebt",
    "userKnown.violationBuilding",
    "rawText",
    "marketStats",
  ]);
  extracted.specialTerms.forEach((_, index) => refs.add(`specialTerms[${index}]`));
  return refs;
}

export function mergeListingAnalysis(
  rules: AnalysisResult,
  llm: ListingAnalysisOut,
  extracted: ExtractedListing,
): AnalysisResult {
  const allowed = allowedEvidenceRefs(extracted);
  const llmRisks: RiskFlag[] = llm.risks.map((risk) => ({
    id: risk.riskId,
    level: risk.level,
    status: risk.status,
    title: soften(risk.title),
    why: soften(risk.why),
    howToCheck: soften(risk.howToCheck),
    evidence: risk.evidence.map((e) => ({ ref: e.ref, quote: soften(e.quote) })),
  }));
  const filteredLlm = filterEvidence(llmRisks, allowed);

  const mergedRisks: RiskFlag[] = rules.risks.map((ruleRisk) => {
    const match = filteredLlm.find((r) => r.id === ruleRisk.id);
    if (!match) return ruleRisk;
    return {
      ...ruleRisk,
      title: match.title || ruleRisk.title,
      why: match.why || ruleRisk.why,
      howToCheck: match.howToCheck || ruleRisk.howToCheck,
    };
  });

  for (const extra of filteredLlm) {
    if (mergedRisks.some((r) => r.id === extra.id)) continue;
    if (extra.status !== "inferred" || extra.evidence.length === 0) continue;
    mergedRisks.push(extra);
  }

  const loanExplanations = rules.loanExplanations.map((item) => {
    const match = llm.loan.find((l) => l.productId === item.productId);
    return match
      ? { productId: item.productId, explanation: soften(match.explanation), caveat: soften(match.caveat) }
      : item;
  });

  return {
    ...rules,
    mode: "llm",
    oneLine: soften(llm.oneLine),
    fit: { ...rules.fit, explanation: soften(llm.fit.explanation) },
    risks: mergedRisks.sort((a, b) => {
      const weight = { high: 3, medium: 2, low: 1 };
      return weight[b.level] - weight[a.level];
    }),
    loanExplanations,
    questions: llm.questions.map((q) => ({ q: soften(q.q), why: soften(q.why) })),
    unknowns: Array.from(new Set([...rules.unknowns, ...llm.unknowns.map(soften)])),
  };
}

export function mergeProgramBrief(
  matches: ProgramMatch[],
  llm: ProgramBriefOut | null,
): { items: ProgramBriefItem[]; overallSummary: string } {
  const templates = matches.map(templateProgramBrief);
  const items = templates.map((template) => {
    const match = llm?.items.find((i) => i.programId === template.programId);
    if (!match) return template;
    const allowedClauses = new Set(template.evidence.map((e) => e.clauseId));
    const evidence = match.evidence
      .filter((e) => allowedClauses.has(e.clauseId))
      .map((e) => ({ clauseId: e.clauseId, quote: soften(e.quote) }));
    return {
      programId: template.programId,
      headline: soften(match.headline) || template.headline,
      summary3: match.summary3.map(soften),
      whyFit: soften(match.whyFit) || template.whyFit,
      toConfirm: match.toConfirm.map((t) => ({ item: soften(t.item), howToCheck: soften(t.howToCheck) })),
      evidence: evidence.length > 0 ? evidence : template.evidence,
    };
  });
  return {
    items,
    overallSummary:
      soften(llm?.overallSummary ?? "") ||
      `조건에 맞는 지원사업 ${matches.length}건을 찾았어요. 자격 충족 항목부터 확인해 보세요.`,
  };
}
