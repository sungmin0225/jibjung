"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { DDayBadge, ModeBadge } from "@/components/common/Badges";
import { Disclaimer } from "@/components/common/Disclaimer";
import { useDerived, conditionsSummary } from "@/lib/hooks/useDerived";
import { useAppStore } from "@/lib/store/useAppStore";
import { PERSONAS, personaById } from "@/lib/demo/personas";
import { buildActionCandidates, greetingFor, pickFallbackActions } from "@/lib/rules/actions";
import { buildNotifications } from "@/lib/rules/notifications";
import { addDays, todayISO } from "@/lib/demo/clock";
import { BUILDING_LABELS, fmtMoney, fmtMoneyShort } from "@/lib/format";
import { DISCLAIMER_TEXT } from "@/lib/constants";
import { briefingCacheKey, readBriefingCache, writeBriefingCache } from "@/lib/briefingCache";
import type { BriefingAction } from "@/lib/types";

export default function HomePage() {
  const { derived, loading } = useDerived();
  const personaId = useAppStore((s) => s.personaId);
  const board = useAppStore((s) => s.board);
  const checklists = useAppStore((s) => s.checklists);
  const vault = useAppStore((s) => s.vault);
  const savedListings = useAppStore((s) => s.savedListings);
  const analyses = useAppStore((s) => s.analyses);
  const profile = useAppStore((s) => s.profile);
  const conditions = useAppStore((s) => s.conditions);
  const markVisited = useAppStore((s) => s.markVisited);
  const applyPersona = useAppStore((s) => s.applyPersona);
  const demoApplied = useRef(false);
  const syncNotifications = useAppStore((s) => s.syncNotifications);
  const notifications = useAppStore((s) => s.notifications);

  const [actions, setActions] = useState<BriefingAction[] | null>(null);
  const [mode, setMode] = useState<"llm" | "rules">("rules");
  const [greeting, setGreeting] = useState("오늘의 집중 브리핑이에요.");
  const [briefingNotice, setBriefingNotice] = useState<string | null>(null);
  const [briefingPending, setBriefingPending] = useState(true);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    markVisited();
  }, [markVisited]);

  // /app?demo=persona-a 처럼 들어오면 해당 샘플 조건을 적용한다.
  useEffect(() => {
    if (demoApplied.current) return;
    demoApplied.current = true;
    const demo = new URLSearchParams(window.location.search).get("demo");
    const found = personaById(demo);
    if (found) applyPersona(found);
  }, [applyPersona]);

  useEffect(() => {
    if (!derived) return;
    const notices = buildNotifications({
      today: derived.today,
      newListings: derived.newListings,
      matches: derived.matches,
      board,
      vault,
      docs: derived.data.docs,
      readIds: notifications.filter((n) => n.read).map((n) => n.id),
    });
    syncNotifications(notices);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [derived, board, vault]);

  const candidates = useMemo(() => {
    if (!derived) return [];
    const today = todayISO();
    const newProgramIds = derived.data.programs
      .filter((p) => p.period?.announcedAt && p.period.announcedAt >= addDays(today, -3))
      .map((p) => p.id);
    return buildActionCandidates({
      today,
      matches: derived.matches,
      listings: derived.filtered,
      board,
      checklists,
      vault,
      profile,
      savedListingIds: savedListings,
      analyzedListingIds: analyses.map((a) => a.listingId).filter((id): id is string => Boolean(id)),
      docDefs: derived.data.docs,
      radiusKm: conditions.radiusKm,
      newProgramIds,
    });
  }, [derived, board, checklists, vault, profile, savedListings, analyses, conditions.radiusKm]);

  useEffect(() => {
    if (!derived) return;
    let alive = true;
    const personaLabel = PERSONAS.find((p) => p.id === personaId)?.label ?? "내 조건";
    const payload = {
      today: derived.today,
      personaLabel,
      conditionsSummary: conditionsSummary(conditions, derived.data.stations),
      candidates,
      counts: {
        newListings: derived.newListings.length,
        newPrograms: candidates.filter((c) => c.type === "new_program").length,
        hopeBoard: Object.values(board).filter((b) => b.status === "hope").length,
        savedListings: savedListings.length,
      },
    };
    const cacheKey = briefingCacheKey(payload);
    const cached = readBriefingCache(cacheKey);
    const fallback = pickFallbackActions(candidates);
    const defaultGreeting = greetingFor(derived.today);

    setActions(fallback);
    setMode("rules");
    setGreeting(defaultGreeting);
    setBriefingNotice(null);

    if (cached) {
      setActions(cached.actions);
      setMode(cached.mode);
      setGreeting(cached.greeting);
      setBriefingPending(false);
      return () => {
        alive = false;
      };
    }

    setBriefingPending(true);
    fetch("/api/briefing", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then(async (response) => {
        if (!alive) return;
        if (response.status === 429) {
          setMode("rules");
          setBriefingNotice("AI 사용량이 잠시 많아 기본 모드로 정리했어요. 잠시 후 다시 시도해 주세요.");
          setBriefingPending(false);
          return;
        }
        if (!response.ok) throw new Error(`briefing ${response.status}`);
        const data = (await response.json()) as {
          actions?: BriefingAction[];
          mode?: "llm" | "rules";
          greeting?: string;
        };
        if (!alive) return;
        if (data.actions) {
          setActions(data.actions);
          setMode(data.mode ?? "rules");
        }
        if (data.greeting) setGreeting(data.greeting);
        if ((data.mode ?? "rules") === "llm" && data.actions) {
          writeBriefingCache(cacheKey, {
            greeting: data.greeting ?? defaultGreeting,
            actions: data.actions,
            mode: "llm",
          });
        } else {
          setBriefingNotice("AI 설명을 잠시 불러오지 못해 규칙 기반으로 정리했어요.");
        }
        setBriefingPending(false);
      })
      .catch(() => {
        if (!alive) return;
        setMode("rules");
        setBriefingNotice("AI 설명을 불러오지 못해 규칙 기반으로 정리했어요.");
        setBriefingPending(false);
      });
    return () => {
      alive = false;
    };
    // 후보가 바뀔 때만 다시 부른다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [derived, retryToken]);

  if (loading || !derived) {
    return <div className="p-6 text-sm text-slate-500">브리핑 준비 중입니다.</div>;
  }

  const persona = PERSONAS.find((p) => p.id === personaId);
  const eligible = derived.matches.filter((m) => m.verdict === "eligible").length;
  const hope = Object.values(board).filter((b) => b.status === "hope").length;
  const market = derived.marketStats.find((s) => s.buildingType === "officetel") ?? derived.marketStats[0];

  return (
    <div className="px-4 py-4 lg:px-0">
      <div className="brand-glow relative overflow-hidden rounded-3xl bg-navy-900 p-4 text-white sm:p-5">
        <Image
          src="/brand/jibjung-logo.png"
          alt=""
          width={512}
          height={512}
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-8 -right-6 hidden w-32 opacity-25 sm:block"
        />
        <p className="text-[11px] font-semibold text-amber-300">
          {persona ? `${persona.label}으로 체험 중` : "내 조건으로 체험 중"}
        </p>
        <h1 className="mt-1 text-xl font-extrabold tracking-tight">{greeting}</h1>
        <p className="mt-1 text-[12px] leading-relaxed text-navy-100">
          {conditionsSummary(conditions, derived.data.stations)}
        </p>
        <div className="relative mt-3 flex flex-wrap gap-1.5">
          <span className="glass-pill">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden />
            매물 {derived.filtered.length}건
          </span>
          <span className="glass-pill">
            <span className="h-1.5 w-1.5 rounded-full bg-mint-400" aria-hidden />
            자격 충족 {eligible}건
          </span>
          <span className="glass-pill">
            <span className="h-1.5 w-1.5 rounded-full bg-azure-400" aria-hidden />
            희망 공고 {hope}건
          </span>
          <span className="glass-pill">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-200" aria-hidden />
            찜 {savedListings.length}건
          </span>
        </div>
        <div className="relative mt-3 flex gap-2">
          <Link href="/app/explore" className="btn btn-accent btn-sm">
            탐색 열기
          </Link>
          <Link href="/app/me" className="btn btn-sm border-white/25 bg-transparent text-white hover:bg-white/10">
            조건 수정
          </Link>
        </div>
      </div>

      <section className="mt-4">
        <div className="flex items-center gap-2">
          <h2 className="section-title">이번 주 할 일 3가지</h2>
          {briefingPending ? <span className="badge badge-neutral">AI 정리 중</span> : <ModeBadge mode={mode} />}
        </div>
        <p className="mt-1 text-[11px] text-slate-500">
          규칙이 후보를 만들고, AI는 그중 골라 다듬습니다.
        </p>
        {briefingNotice ? (
          <div
            role="status"
            className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] leading-relaxed text-amber-800"
          >
            <span>{briefingNotice}</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm shrink-0"
              onClick={() => setRetryToken((value) => value + 1)}
            >
              다시 시도
            </button>
          </div>
        ) : null}

        <div className="mt-2 space-y-2">
          {(actions ?? []).map((action, index) => (
            <article key={action.candidateId} className="card p-3.5">
              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-amber-400 to-amber-500 text-[13px] font-bold text-navy-900 shadow-[inset_0_1px_0_rgba(255,255,255,.45),0_4px_10px_-4px_rgba(245,158,11,.6)]">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-bold leading-snug text-navy-900">{action.title}</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-slate-600">{action.reason}</p>
                  <Link href={action.deepLink} className="btn btn-secondary btn-sm mt-2">
                    {action.cta}
                  </Link>
                </div>
              </div>
            </article>
          ))}
          {actions !== null && actions.length === 0 ? (
            <div className="card card-pad text-[13px] text-slate-600">
              지금 급한 일은 없습니다. 조건을 넓히거나 지원사업을 둘러보세요.
            </div>
          ) : null}
        </div>
      </section>

      <section className="mt-4 grid gap-2 sm:grid-cols-2">
        <div className="card card-pad">
          <div className="flex items-center justify-between">
            <h2 className="section-title">새 소식</h2>
            <span className="badge badge-info">데모 시계 기준</span>
          </div>
          <ul className="mt-2 space-y-2 text-[13px]">
            <li className="flex items-center justify-between">
              <span className="text-slate-600">새로 맞는 매물</span>
              <Link href="/app/explore" className="inline-flex min-h-10 min-w-[44px] items-center justify-end px-1 py-2 font-bold text-navy-800 underline">
                {derived.newListings.length}건
              </Link>
            </li>
            <li className="flex items-center justify-between">
              <span className="text-slate-600">새 공고</span>
              <Link href="/app/programs" className="inline-flex min-h-10 min-w-[44px] items-center justify-end px-1 py-2 font-bold text-navy-800 underline">
                {candidates.filter((c) => c.type === "new_program").length}건
              </Link>
            </li>
            <li className="flex items-center justify-between">
              <span className="text-slate-600">마감 임박 희망 공고</span>
              <Link href="/app/programs" className="inline-flex min-h-10 min-w-[44px] items-center justify-end px-1 py-2 font-bold text-navy-800 underline">
                {candidates.filter((c) => c.type === "deadline" || c.type === "deadline_docs").length}건
              </Link>
            </li>
          </ul>
        </div>

        <div className="card card-pad">
          <h2 className="section-title">반경 참고 시세</h2>
          {market ? (
            <>
              <p className="mt-2 text-[13px] text-slate-600">
                {BUILDING_LABELS[market.buildingType]} {market.dealType === "jeonse" ? "전세" : market.dealType === "monthly" ? "월세" : "매매"}{" "}
                중위값 <strong className="text-navy-800">{fmtMoneyShort(market.medianDeposit)}</strong>
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                표본 {market.sampleCount}건, {market.asOf} 기준. 개별 매물 감정가 아님.
              </p>
            </>
          ) : (
            <p className="mt-2 text-[12px] text-slate-500">
              {conditions.anchors.length > 0
                ? "이 기준역은 데모 시세 통계가 없습니다. 샘플 통계는 신도림, 영등포구청, 당산, 사당, 홍대입구에만 있어요."
                : "기준역을 고르면 시세가 보입니다."}
            </p>
          )}
          <p className="mt-2 text-[11px] text-slate-500">
            내 예산 {fmtMoney(conditions.dealType === "sale" ? conditions.salePriceMax : conditions.depositMax)}
          </p>
        </div>
      </section>

      <section className="mt-4 card card-pad">
        <div className="flex items-center justify-between">
          <h2 className="section-title">내 공고 보드</h2>
          <Link href="/app/programs" className="text-[12px] font-semibold text-navy-700 underline">
            전체 보기
          </Link>
        </div>
        {Object.keys(board).length === 0 ? (
          <p className="mt-2 text-[12px] text-slate-500">
            표시한 공고가 없습니다. 지원 탭에서 관심, 희망을 누르면 마감 관리가 시작됩니다.
          </p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {Object.values(board)
              .filter((entry) => entry.status === "hope" || entry.status === "applied")
              .slice(0, 4)
              .map((entry) => {
                const match = derived.matches.find((m) => m.program.id === entry.programId);
                if (!match) return null;
                return (
                  <li key={entry.programId} className="flex items-center gap-2 rounded-lg border border-line px-2.5 py-2">
                    <span className="badge badge-neutral">{entry.status === "hope" ? "희망" : "신청완료"}</span>
                    <Link href={`/app/programs/${match.program.id}`} className="min-w-0 flex-1 truncate text-[12px] font-semibold text-navy-900">
                      {match.program.title}
                    </Link>
                    <DDayBadge dDay={match.dDay} />
                  </li>
                );
              })}
          </ul>
        )}
      </section>

      <div className="mt-4">
        <Disclaimer text={DISCLAIMER_TEXT} compact />
      </div>
    </div>
  );
}
