import { dDay } from "@/lib/demo/clock";
import { fmtMoney } from "@/lib/format";
import type {
  ActionCandidate,
  ActionCandidateType,
  BoardEntry,
  BriefingAction,
  DocVaultEntry,
  FilteredListing,
  Profile,
  ProgramMatch,
} from "@/lib/types";

export type DocDef = { docId: string; name: string; validDays?: number; note?: string };

export type ActionInput = {
  today: string;
  matches: ProgramMatch[];
  listings: FilteredListing[];
  board: Record<string, BoardEntry>;
  checklists: Record<string, Record<string, boolean>>;
  vault: Record<string, DocVaultEntry>;
  profile: Profile;
  savedListingIds: string[];
  analyzedListingIds: string[];
  docDefs: DocDef[];
  radiusKm: number;
  newProgramIds: string[];
};

function missingDocs(programId: string, docIds: string[], checklists: ActionInput["checklists"]): number {
  const done = checklists[programId] ?? {};
  return docIds.filter((id) => !done[id]).length;
}

export function buildActionCandidates(input: ActionInput): ActionCandidate[] {
  const candidates: ActionCandidate[] = [];
  const { matches, board, checklists, vault, profile, docDefs } = input;

  // 1. 희망 공고 마감 임박 + 서류 미비
  for (const match of matches) {
    const entry = board[match.program.id];
    if (!entry || entry.status !== "hope") continue;
    const d = dDay(match.program.period?.applyEnd, new Date(`${input.today}T00:00:00+09:00`));
    if (d === null || d < 0) continue;
    const docIds = match.program.requiredDocs.map((rd) => rd.docId);
    const missing = missingDocs(match.program.id, docIds, checklists);
    if (d <= 3 && missing > 0) {
      candidates.push({
        candidateId: `deadline_docs:${match.program.id}`,
        type: "deadline_docs",
        priority: 100,
        title: `${match.program.title} 서류 ${missing}개 준비하기`,
        reason: `마감까지 ${d}일 남았고 아직 ${missing}개 서류가 체크되지 않았어요.`,
        cta: "체크리스트 열기",
        deepLink: `/app/programs/${match.program.id}#checklist`,
        facts: { programTitle: match.program.title, dDay: d, missingDocs: missing },
      });
    } else if (d <= 7) {
      candidates.push({
        candidateId: `deadline:${match.program.id}`,
        type: "deadline",
        priority: missing > 0 ? 70 : 68,
        title: `${match.program.title} 마감 ${d}일 전 점검하기`,
        reason: `접수 마감이 ${match.program.period?.applyEnd}이에요. 남은 서류 ${missing}개를 확인해 보세요.`,
        cta: "체크리스트 열기",
        deepLink: `/app/programs/${match.program.id}#checklist`,
        facts: { programTitle: match.program.title, dDay: d, missingDocs: missing },
      });
    }
  }

  // 2. 신규 매칭 공고
  for (const match of matches) {
    if (!input.newProgramIds.includes(match.program.id)) continue;
    if (match.verdict === "ineligible" || match.score < 70) continue;
    candidates.push({
      candidateId: `new_program:${match.program.id}`,
      type: "new_program",
      priority: 85,
      title: `새 공고 ${match.program.title} 확인하기`,
      reason: `내 조건 적합도 ${match.score}점, ${match.dDay !== null ? `마감까지 ${match.dDay}일` : "상시 접수"}이에요.`,
      cta: "3줄 요약 보기",
      deepLink: `/app/programs/${match.program.id}`,
      facts: { programTitle: match.program.title, score: match.score, dDay: match.dDay ?? -1 },
    });
  }

  // 3. 찜 매물 중 위험 신호 미확인
  for (const item of input.listings) {
    if (!input.savedListingIds.includes(item.listing.id)) continue;
    if (input.analyzedListingIds.includes(item.listing.id)) continue;
    const risky = item.listing.scenarioTags.some((t) => t !== "good_fit");
    if (!risky) continue;
    candidates.push({
      candidateId: `risk_unchecked:${item.listing.id}`,
      type: "risk_unchecked",
      priority: 80,
      title: "찜한 매물의 위험 신호 확인하기",
      reason: `${item.listing.nearestStation.name} 근처 ${fmtMoney(item.listing.deposit)} 매물이에요. 분석으로 권리관계 확인 항목을 받아보세요.`,
      cta: "분석 결과 보기",
      deepLink: `/app/analyze?listing=${item.listing.id}`,
      facts: { listingId: item.listing.id, score: item.fit.score },
    });
  }

  // 4. 신규 매칭 매물
  const newListings = input.listings.filter((l) => l.isNew && l.fit.score >= 75).slice(0, 2);
  for (const item of newListings) {
    candidates.push({
      candidateId: `new_listing:${item.listing.id}`,
      type: "new_listing",
      priority: 65,
      title: `새 매물 ${item.listing.nearestStation.name} 근처 ${fmtMoney(item.listing.deposit)} 살펴보기`,
      reason: `적합도 ${item.fit.score}점, 역까지 ${item.listing.nearestStation.distanceM}m예요.`,
      cta: "매물 보기",
      deepLink: `/app/explore/${item.listing.id}`,
      facts: { listingId: item.listing.id, score: item.fit.score },
    });
  }

  // 5. 보관함 서류 유효기간 만료 임박
  for (const doc of docDefs) {
    const entry = vault[doc.docId];
    if (!entry?.has || !entry.issuedAt || !doc.validDays) continue;
    const age = dDay(entry.issuedAt, new Date(`${input.today}T00:00:00+09:00`));
    if (age === null) continue;
    const remaining = doc.validDays + age;
    if (remaining <= 7) {
      candidates.push({
        candidateId: `doc_expiry:${doc.docId}`,
        type: "doc_expiry",
        priority: 60,
        title: `${doc.name} 재발급 준비하기`,
        reason: `발급 후 ${doc.validDays}일이 지나면 다시 떼야 해요. 남은 기간은 ${Math.max(0, remaining)}일입니다.`,
        cta: "서류 보관함 열기",
        deepLink: `/app/me/docs`,
        facts: { docName: doc.name, remaining },
      });
    }
  }

  // 6. 자격 프로필 모름 항목
  const unknownFields: string[] = [];
  if (!profile.incomeBand.self && !profile.incomeBand.combined) unknownFields.push("소득 구간");
  if (!profile.assetBand) unknownFields.push("총자산 구간");
  if (profile.isHomeless === null) unknownFields.push("무주택 여부");
  if (!profile.birthYear) unknownFields.push("출생연도");
  if (unknownFields.length > 0) {
    candidates.push({
      candidateId: "profile_unknown",
      type: "profile_unknown",
      priority: 40,
      title: `내 정보 ${unknownFields.length}개 채우기`,
      reason: `${unknownFields.join(", ")}을 입력하면 자격 판정 정확도가 올라가요.`,
      cta: "내 정보 열기",
      deepLink: `/app/me`,
      facts: { count: unknownFields.length, fields: unknownFields.join(", ") },
    });
  }

  // 7. 반경 조정 제안
  if (input.listings.length === 0) {
    candidates.push({
      candidateId: "widen_radius",
      type: "widen_radius",
      priority: 35,
      title: "반경을 조금 넓혀보기",
      reason: `반경 ${input.radiusKm}km 안에 조건에 맞는 매물이 없어요. 0.5km 넓히면 후보가 생길 수 있습니다.`,
      cta: "탐색 열기",
      deepLink: `/app/explore`,
      facts: { radiusKm: input.radiusKm },
    });
  }

  // 8. 후보가 3개보다 적으면 비교와 점검 행동으로 채운다.
  if (candidates.length < 3 && input.listings.length > 0) {
    const best = input.listings[0];
    if (best) {
      candidates.push({
        candidateId: `compare_listings:${best.listing.id}`,
        type: "new_listing",
        priority: 30,
        title: `조건에 맞는 매물 ${input.listings.length}건 비교하기`,
        reason: `가장 높은 적합도는 ${best.fit.score}점이에요. 가격과 거리를 나란히 비교해 보세요.`,
        cta: "탐색 열기",
        deepLink: `/app/explore`,
        facts: { count: input.listings.length, score: best.fit.score },
      });
    }
  }

  if (candidates.length < 3) {
    const eligible = matches.filter((m) => m.verdict === "eligible");
    if (eligible.length > 0) {
      candidates.push({
        candidateId: "review_eligible",
        type: "new_program",
        priority: 28,
        title: `자격 충족 지원사업 ${eligible.length}건 확인하기`,
        reason: "지금 조건으로 신청할 수 있는 사업부터 준비 순서를 정해 보세요.",
        cta: "지원사업 보기",
        deepLink: "/app/programs",
        facts: { count: eligible.length },
      });
    }
  }

  if (candidates.length < 3) {
    candidates.push({
      candidateId: "profile_checkup",
      type: "profile_unknown",
      priority: 25,
      title: "내 조건과 자격 정보 점검하기",
      reason: "입력한 조건이 실제 상황과 맞는지 확인하면 추천 정확도가 올라갑니다.",
      cta: "내 정보 열기",
      deepLink: "/app/me",
      facts: {},
    });
  }

  return candidates.sort((a, b) => b.priority - a.priority).slice(0, 10);
}

export function pickFallbackActions(candidates: ActionCandidate[]): BriefingAction[] {
  const picked: ActionCandidate[] = [];
  const typeCount: Record<string, number> = {};
  for (const candidate of candidates) {
    if (picked.length >= 3) break;
    const count = typeCount[candidate.type] ?? 0;
    if (count >= 2 && candidate.priority < 90) continue;
    picked.push(candidate);
    typeCount[candidate.type] = count + 1;
  }
  for (const candidate of candidates) {
    if (picked.length >= 3) break;
    if (!picked.includes(candidate)) picked.push(candidate);
  }
  return picked.map((c) => ({
    candidateId: c.candidateId,
    title: c.title,
    reason: c.reason,
    cta: c.cta,
    deepLink: c.deepLink,
    type: c.type,
  }));
}

export function greetingFor(today: string): string {
  const hour = Number(today.length > 0 ? new Date().getHours() : 0);
  if (hour < 11) return "좋은 아침이에요. 오늘의 집중 브리핑이에요.";
  if (hour < 18) return "오늘의 집중 브리핑이에요.";
  return "오늘 하루도 수고 많았어요. 집중 브리핑이에요.";
}

export type { ActionCandidateType };
