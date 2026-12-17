import type { ExtractedListing, RiskFlag } from "@/lib/types";

export type RiskInput = {
  extracted: ExtractedListing;
  rawText: string;
  marketStats?: { medianDeposit: number; asOf: string; sampleCount: number } | null;
  moveInBy: string | null;
};

const SPECIAL_TERM_KEYWORDS = [
  "현 시설 상태",
  "원상복구 면제",
  "원상복구를 면제",
  "보증금 반환은 신규",
  "신규 임차인",
  "근저당 말소",
  "임차인 부담",
  "수리 책임",
];

const levelWeight = { high: 3, medium: 2, low: 1 } as const;

export function detectRisks(input: RiskInput): RiskFlag[] {
  const { extracted, rawText, marketStats } = input;
  const flags: RiskFlag[] = [];
  const deposit = extracted.deposit;
  const market = extracted.userKnown.marketSalePrice ?? null;
  const senior = extracted.userKnown.seniorDebt ?? null;
  const isJeonse = extracted.dealType === "jeonse" || (extracted.dealType === null && !!deposit && !extracted.monthlyRent);

  // R1 전세가율 높음
  if (isJeonse && deposit !== null && market !== null && market > 0) {
    const ratio = deposit / market;
    if (ratio >= 0.8) {
      flags.push({
        id: "R1",
        level: "high",
        status: "confirmed",
        title: "전세가율이 높습니다",
        why: `보증금이 매매 시세의 ${Math.round(ratio * 100)}% 수준입니다. 집값이 조금만 떨어져도 보증금 회수 위험이 커집니다.`,
        howToCheck:
          "국토교통부 실거래가 공개시스템에서 같은 동네, 같은 면적의 최근 매매 실거래를 확인하고, 등기부등본의 근저당과 함께 따져보세요.",
        evidence: [
          { ref: "extracted.deposit", quote: `보증금 ${deposit}만 원` },
          { ref: "userKnown.marketSalePrice", quote: `사용자 입력 매매 시세 ${market}만 원` },
        ],
      });
    }
  }

  // R1u 전세가율 확인 불가
  if (isJeonse && market === null) {
    flags.push({
      id: "R1u",
      level: "medium",
      status: "unknown",
      title: "전세가율을 확인하지 못했습니다",
      why: "매매 시세를 입력하지 않아 보증금이 집값 대비 어느 수준인지 판단할 수 없습니다.",
      howToCheck:
        "국토교통부 실거래가 공개시스템에서 같은 동네, 같은 면적 최근 6개월 매매가를 찾아 입력하면 계산해 드립니다.",
      evidence: [{ ref: "extracted.deposit", quote: "매매 시세 미입력" }],
    });
  }

  // R2 선순위 채권
  if (senior !== null && market !== null && market > 0 && deposit !== null) {
    const ratio = (deposit + senior) / market;
    if (ratio >= 0.8) {
      flags.push({
        id: "R2",
        level: "high",
        status: "confirmed",
        title: "선순위 채권과 보증금 합계가 시세에 가깝습니다",
        why: `채권최고액 ${senior}만 원과 보증금을 더하면 매매 시세의 ${Math.round(ratio * 100)}%입니다. 경매로 넘어가면 보증금을 다 돌려받기 어려울 수 있습니다.`,
        howToCheck:
          "등기부등본 갑구와 을구에서 근저당권, 가압류, 신탁 등기를 확인하고, 말소 조건을 계약서에 적으세요.",
        evidence: [{ ref: "userKnown.seniorDebt", quote: `채권최고액 ${senior}만 원` }],
      });
    }
  } else if (senior === null) {
    flags.push({
      id: "R2u",
      level: "high",
      status: "unknown",
      title: "등기부상 선순위 채권을 확인하지 못했습니다",
      why: "내 보증금보다 먼저 변제받는 근저당이 있으면 보증금 회수 순서가 뒤로 밀립니다.",
      howToCheck:
        "인터넷등기소에서 열람한 등기부등본 을구의 근저당권 설정 금액(채권최고액)을 확인해 직접 입력해 보세요. 계약 당일 기준으로 다시 떼는 것이 안전합니다.",
      evidence: [{ ref: "extracted.deposit", quote: "선순위 채권 미입력" }],
    });
  }

  // R3 위반건축물
  const violationFromText = /위반\s*건축물|무단\s*증축|불법\s*증축/.test(rawText);
  if (extracted.userKnown.violationBuilding === true || violationFromText) {
    flags.push({
      id: "R3",
      level: "high",
      status: extracted.userKnown.violationBuilding === true ? "confirmed" : "inferred",
      title: "위반건축물 표시가 의심됩니다",
      why: "허가와 다르게 지은 건물은 전세자금대출과 보증보험 가입이 제한될 수 있습니다.",
      howToCheck:
        "정부24에서 건축물대장을 발급해 건축물현황의 위반건축물 표시(빨간 글씨)를 확인하세요. 표시가 있으면 대출과 보증보험 가능 여부를 먼저 확인해야 합니다.",
      evidence: [
        {
          ref: violationFromText ? "rawText" : "userKnown.violationBuilding",
          quote: violationFromText ? "매물 설명에 위반건축물 또는 증축 언급" : "사용자 입력: 위반건축물 해당",
        },
      ],
    });
  }

  // R4 관리비 과다
  if (extracted.maintenanceFee !== null && extracted.areaM2 !== null && extracted.areaM2 > 0) {
    const perM2 = extracted.maintenanceFee / extracted.areaM2;
    if (perM2 >= 0.6) {
      flags.push({
        id: "R4",
        level: "low",
        status: "inferred",
        title: "관리비가 면적 대비 높은 편입니다",
        why: `면적 1㎡당 관리비가 약 ${perM2.toFixed(2)}만 원으로, 같은 유형 샘플의 상위 구간에 가깝습니다. 매달 고정 지출이 커집니다.`,
        howToCheck: "관리비에 포함된 항목(수도, 난방, 인터넷, 청소)과 최근 3개월 부과 내역을 중개사에게 요청하세요.",
        evidence: [{ ref: "extracted.maintenanceFee", quote: `관리비 ${extracted.maintenanceFee}만 원` }],
      });
    }
  }

  // R5 특약 주의
  const riskyTerms = extracted.specialTerms.filter((term) => SPECIAL_TERM_KEYWORDS.some((k) => term.includes(k)));
  if (riskyTerms.length > 0) {
    flags.push({
      id: "R5",
      level: "medium",
      status: "inferred",
      title: "불리할 수 있는 특약 문구가 있습니다",
      why: "수리 책임을 임차인에게 넘기거나 보증금 반환 시점을 미루는 특약은 분쟁의 원인이 됩니다.",
      howToCheck: "특약 문구를 계약서에서 삭제하거나, 반환 시점과 수리 범위를 구체적으로 적도록 요청하세요.",
      evidence: riskyTerms.map((term, i) => ({ ref: `specialTerms[${i}]`, quote: term })),
    });
  }

  // R6 시세 대비 저가
  if (marketStats && marketStats.medianDeposit > 0 && deposit !== null && isJeonse) {
    if (deposit < marketStats.medianDeposit * 0.7) {
      flags.push({
        id: "R6",
        level: "medium",
        status: "inferred",
        title: "같은 지역 시세보다 보증금이 낮습니다",
        why: `반경 내 최근 전세 중위값 ${marketStats.medianDeposit}만 원보다 낮습니다. 급매나 권리관계 문제일 수 있어 저렴한 이유를 확인해야 합니다.`,
        howToCheck: "중개사에게 급매 사유, 집주인 변경 여부, 선순위 채권, 보증보험 가입 가능 여부를 물어보세요.",
        evidence: [{ ref: "marketStats", quote: `중위값 ${marketStats.medianDeposit}만 원 (${marketStats.asOf} 기준)` }],
      });
    }
  }

  // R7 입주일 불일치
  if (extracted.moveInDate && input.moveInBy && extracted.moveInDate > input.moveInBy) {
    flags.push({
      id: "R7",
      level: "low",
      status: "confirmed",
      title: "입주 가능일이 희망 시기보다 늦습니다",
      why: `입주 가능일 ${extracted.moveInDate}이 희망 시기 ${input.moveInBy}보다 늦습니다.`,
      howToCheck: "기존 임차인의 퇴거 일정과 잔금일을 확인하고, 늦어질 때의 조건을 특약에 적으세요.",
      evidence: [{ ref: "extracted.moveInDate", quote: extracted.moveInDate }],
    });
  }

  return flags.sort((a, b) => levelWeight[b.level] - levelWeight[a.level]);
}

export const BASE_QUESTIONS: Array<{ q: string; why: string }> = [
  {
    q: "등기부등본을 계약 당일 기준으로 다시 확인할 수 있을까요? 현재 근저당이나 다른 권리 설정이 있나요?",
    why: "계약 직전 권리 변동을 확인하는 가장 기본 절차입니다.",
  },
  {
    q: "이 집의 최근 매매 시세는 어느 정도로 보시나요? 보증금과 선순위 채권을 합하면 시세 대비 어느 수준인가요?",
    why: "전세가율과 선순위 채권을 함께 판단해야 보증금 회수 위험을 알 수 있습니다.",
  },
  {
    q: "전세보증금 반환보증 가입이 가능한 매물인지 확인해 주실 수 있나요?",
    why: "보증보험 가입이 되면 보증금 회수 위험이 크게 줄어듭니다.",
  },
  {
    q: "관리비에 포함된 항목과 최근 몇 달간 실제 부과 금액을 알 수 있을까요?",
    why: "관리비는 매달 나가는 고정 지출입니다.",
  },
  {
    q: "건축물대장상 위반건축물 표시나 용도 문제는 없나요?",
    why: "위반건축물이면 대출과 보증보험 가입이 제한될 수 있습니다.",
  },
  {
    q: "특약에 적힌 문구가 실제로 어떤 의미인지, 수리 책임은 누구에게 있는지 설명해 주실 수 있나요?",
    why: "특약 문구는 분쟁이 생겼을 때 기준이 됩니다.",
  },
  {
    q: "잔금일과 입주일, 기존 세입자 퇴거 일정은 어떻게 되나요?",
    why: "잔금과 입주 일정이 어긋나면 임시 거처 비용이 생깁니다.",
  },
  {
    q: "집주인 본인과 계약하나요? 대리인이라면 위임장과 인감증명을 확인할 수 있을까요?",
    why: "대리 계약은 위임 관계를 확인하지 않으면 무효가 될 수 있습니다.",
  },
];

export const RISK_QUESTIONS: Record<string, { q: string; why: string }> = {
  R1: {
    q: "보증금이 매매 시세의 80%를 넘는데, 보증금을 낮추거나 보증보험에 가입할 수 있을까요?",
    why: "전세가율이 높으면 집값 하락 시 보증금을 돌려받기 어려울 수 있습니다.",
  },
  R2: {
    q: "근저당 설정 금액이 얼마인지, 잔금일에 말소해 주실 수 있는지 확인하고 싶습니다.",
    why: "선순위 채권이 남아 있으면 보증금 변제 순서가 뒤로 밀립니다.",
  },
  R3: {
    q: "건축물대장에 위반건축물 표시가 있는데, 전세자금대출과 보증보험 가입이 가능한가요?",
    why: "위반건축물은 대출과 보증보험 가입이 제한될 수 있습니다.",
  },
  R4: {
    q: "관리비에 어떤 항목이 포함되어 있고, 겨울철 난방비는 별도인가요?",
    why: "관리비 항목에 따라 실제 월 주거비가 크게 달라집니다.",
  },
  R5: {
    q: "특약에 적힌 '현 시설 상태' 조항을 삭제하고, 누수와 보일러 등 주요 설비는 집주인이 수리하는 것으로 바꿀 수 있을까요?",
    why: "수리 책임을 임차인에게 넘기는 특약은 나중에 큰 비용이 될 수 있습니다.",
  },
  R6: {
    q: "같은 동네 다른 매물보다 보증금이 낮은 이유가 있나요?",
    why: "시세보다 크게 낮은 매물은 권리관계나 집 상태에 문제가 있을 수 있습니다.",
  },
  R7: {
    q: "기존 세입자 퇴거가 늦어지면 어떻게 처리하나요?",
    why: "입주일이 밀리면 임시 거처 비용이 발생합니다.",
  },
};

export function buildQuestions(risks: RiskFlag[]): Array<{ q: string; why: string }> {
  const linked = risks.map((r) => RISK_QUESTIONS[r.id]).filter(Boolean) as Array<{ q: string; why: string }>;
  const merged = [...linked, ...BASE_QUESTIONS];
  const seen = new Set<string>();
  const unique = merged.filter((item) => {
    if (seen.has(item.q)) return false;
    seen.add(item.q);
    return true;
  });
  return unique.slice(0, 10);
}

export const CHECKLIST_TEMPLATE = {
  beforeContract: [
    "등기부등본(계약 당일 기준)과 건축물대장을 직접 발급해 확인",
    "국토교통부 실거래가로 같은 동네 매매 시세와 전세 시세 확인",
    "전세보증금 반환보증 가입 가능 여부 확인",
    "집주인 신분증과 등기부상 소유자 일치 확인(대리인은 위임장, 인감증명)",
    "관리비 포함 항목과 최근 3개월 부과 내역 확인",
  ],
  atContract: [
    "계약금은 집주인 명의 계좌로 이체하고 영수증 받기",
    "특약에 근저당 말소, 수리 책임, 보증금 반환 시점 명시",
    "계약서에 입주일과 잔금일을 구체적으로 기재",
    "계약금 5% 이상 지급한 영수증 보관(대출 요건)",
    "부동산 전자계약 여부 확인(대출 우대 조건)",
  ],
  beforeBalance: [
    "잔금일 당일 등기부등본 재열람",
    "잔금과 동시에 전입신고와 확정일자 받기",
    "보증금 반환보증 또는 전세자금대출 실행 확인",
    "시설 상태 사진과 검침값 기록",
    "관리비 정산 내역 확인",
  ],
};
