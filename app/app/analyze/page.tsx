"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ResultSections } from "@/components/analyze/ResultSections";
import { DemoBadge } from "@/components/common/Badges";
import { useAppData } from "@/lib/hooks/useAppData";
import { useDerived } from "@/lib/hooks/useDerived";
import { useAppStore, type AnalysisRecord } from "@/lib/store/useAppStore";
import { extractListing } from "@/lib/extract/listingText";
import { extractedFromListing, listingToRawText } from "@/lib/analyze/run";
import { GENERIC_SAMPLE_LISTING_ID, PERSONAS } from "@/lib/demo/personas";
import { BUILDING_LABELS, fmtDistance, fmtMoney } from "@/lib/format";
import type { AnalysisResult, ExtractedListing, OgPreview } from "@/lib/types";

type Step = "input" | "confirm" | "result";

export default function AnalyzePage() {
  const { data } = useAppData();
  const { derived } = useDerived();
  const personaId = useAppStore((s) => s.personaId);
  const analyses = useAppStore((s) => s.analyses);
  const addAnalysis = useAppStore((s) => s.addAnalysis);
  const conditions = useAppStore((s) => s.conditions);
  const profile = useAppStore((s) => s.profile);

  const [step, setStep] = useState<Step>("input");
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [og, setOg] = useState<OgPreview | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<ExtractedListing | null>(null);
  const [rawText, setRawText] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [sourceKind, setSourceKind] = useState<"sample" | "url" | "text">("text");
  const [activeSampleId, setActiveSampleId] = useState<string | null>(null);
  const handledQuery = useRef(false);

  const persona = PERSONAS.find((p) => p.id === personaId);

  const samples = useMemo(() => {
    if (!data) return [];
    const ids = [persona?.sampleListingId, GENERIC_SAMPLE_LISTING_ID, ...PERSONAS.map((p) => p.sampleListingId)].filter(
      (id): id is string => Boolean(id),
    );
    const unique = [...new Set(ids)];
    return unique
      .map((id) => data.listings.find((l) => l.id === id))
      .filter((l): l is NonNullable<typeof l> => Boolean(l))
      .slice(0, 4);
  }, [data, persona]);

  const prepareSample = (listingId: string) => {
    if (!data) return;
    const listing = data.listings.find((l) => l.id === listingId);
    if (!listing) return;
    const extractedValue = extractedFromListing(listing);
    const raw = listingToRawText(listing);
    setActiveSampleId(listingId);
    setSourceKind("sample");
    setExtracted(extractedValue);
    setRawText(raw);
    setText(raw);
    setOg(null);
    setResult(null);
    setSaved(false);
    setStep("confirm");
    setStatusMessage("샘플 매물을 불러왔습니다. 값을 확인하고 분석하세요.");
  };

  useEffect(() => {
    if (handledQuery.current || !data) return;
    const params = new URLSearchParams(window.location.search);
    const listingId = params.get("listing");
    if (listingId) {
      handledQuery.current = true;
      prepareSample(listingId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // 모바일에서 결과·확인 화면으로 바뀔 때 이전 스크롤 위치가 남지 않도록 맨 위로 올린다.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  const fetchPreview = async () => {
    if (!url.trim()) return;
    setBusy(true);
    setStatusMessage("링크 읽는 중입니다.");
    try {
      const response = await fetch("/api/og-preview", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const preview = (await response.json()) as OgPreview;
      setOg(preview);
      if (preview.ok) {
        const merged = [preview.title, preview.description].filter(Boolean).join("\n");
        setText((current) => (current ? `${current}\n${merged}` : merged));
        setSourceKind("url");
        setStatusMessage("링크 설명을 가져왔습니다. 확인 후 분석하세요. 부족하면 설명을 직접 붙여넣으세요.");
      } else {
        setStatusMessage("링크 정보가 부족합니다. 매물 설명을 붙여넣어 주세요.");
      }
    } catch {
      setStatusMessage("링크를 읽지 못했습니다. 매물 설명을 붙여넣어 주세요.");
    } finally {
      setBusy(false);
    }
  };

  const runExtraction = () => {
    if (!text.trim()) {
      setStatusMessage("매물 설명을 붙여넣어 주세요.");
      return;
    }
    const value = extractListing(text.slice(0, 4000));
    setExtracted(value);
    setRawText(text.slice(0, 4000));
    setActiveSampleId(null);
    if (sourceKind !== "url") setSourceKind("text");
    setStep("confirm");
    setStatusMessage("추출한 값을 확인하세요. 틀리면 직접 고칠 수 있습니다.");
  };

  const runAnalysis = async () => {
    if (!extracted) return;
    setBusy(true);
    setStatusMessage("적합도, 대출, 위험 신호 계산 중입니다.");
    try {
      const response = await fetch("/api/analyze-listing", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          source: { url: url || undefined, og: og?.ok ? { title: og.title, description: og.description, siteName: og.siteName } : undefined, rawText },
          extracted,
          conditions,
          profile,
        }),
      });
      const payload = (await response.json()) as { ok: boolean; result?: AnalysisResult; reason?: string };
      if (!payload.ok || !payload.result) {
        setStatusMessage("분석에 실패했습니다. 잠시 후 다시 시도해 주세요.");
        return;
      }
      setResult(payload.result);
      setStep("result");
      setStatusMessage(payload.result.mode === "llm" ? "AI 설명까지 더해 분석을 마쳤습니다." : "규칙 기반으로 분석을 마쳤습니다.");
    } catch {
      setStatusMessage("요청에 실패했습니다. 네트워크 확인 후 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  const saveResult = () => {
    if (!result || !extracted) return;
    const record: AnalysisRecord = {
      id: `analysis-${Date.now()}`,
      createdAt: new Date().toISOString(),
      listingId: activeSampleId ?? undefined,
      title: activeSampleId
        ? `${extracted.address ?? "샘플"} ${extracted.deposit ? fmtMoney(extracted.deposit) : ""}`.trim()
        : `${extracted.address ?? "붙여넣은 매물"} ${extracted.deposit ? fmtMoney(extracted.deposit) : ""}`.trim(),
      sourceKind,
      rawText,
      extracted,
      result,
    };
    addAnalysis(record);
    setSaved(true);
  };

  const updateExtracted = (patch: Partial<ExtractedListing>) => setExtracted((current) => (current ? { ...current, ...patch } : current));

  return (
    <div className="px-4 py-4 lg:px-0" id="analyze-top">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h1 className="text-lg font-extrabold text-navy-900">매물 분석</h1>
        <span className="badge badge-neutral">붙여넣은 내용은 저장하지 않습니다</span>
      </div>

      {step === "input" ? (
        <div className="space-y-3">
          <section className="card card-pad">
            <label className="field-label" htmlFor="listing-url">
              매물 링크 (선택)
            </label>
            <div className="flex gap-2">
              <input
                id="listing-url"
                className="input"
                placeholder="https://"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                inputMode="url"
              />
              <button type="button" className="btn btn-secondary shrink-0" onClick={fetchPreview} disabled={busy}>
                링크 읽기
              </button>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              입력한 페이지의 제목과 설명만 읽습니다. 로그인 우회, 링크 추적 없음.
            </p>

            <label className="field-label mt-4" htmlFor="listing-text">
              또는 매물 설명 붙여넣기
            </label>
            <textarea
              id="listing-text"
              className="input min-h-[120px]"
              placeholder="예: 전세 1억 3,500만 원, 전용 23㎡, 8층, 관리비 12만 원, 즉시 입주. 특약: 현 시설 상태로 계약"
              maxLength={4000}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <p className="mt-1 text-right text-[11px] text-slate-400">{text.length} / 4000</p>

            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary" onClick={runExtraction} disabled={busy}>
                분석하기
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => { setText(""); setUrl(""); setOg(null); setStatusMessage(null); }}>
                입력 지우기
              </button>
            </div>
            {statusMessage ? <p className="mt-2 text-[12px] text-warn">{statusMessage}</p> : null}
          </section>

          <section className="card card-pad">
            <h2 className="section-title">샘플 매물로 분석해보기</h2>
            <p className="mt-1 text-[12px] text-slate-500">위험 신호가 담긴 데모 매물입니다. 누르면 확인 화면으로 넘어갑니다.</p>
            <ul className="mt-2 space-y-2">
              {samples.map((listing) => (
                <li key={listing.id}>
                  <button
                    type="button"
                    onClick={() => prepareSample(listing.id)}
                    className="w-full rounded-xl border border-line p-3 text-left transition hover:border-navy-400"
                  >
                    <div className="flex items-center gap-1.5">
                      <DemoBadge />
                      <span className="chip">{BUILDING_LABELS[listing.buildingType]}</span>
                      <span className="ml-auto text-[13px] font-bold text-navy-800">
                        {listing.dealType === "monthly"
                          ? `${fmtMoney(listing.deposit)} / ${listing.monthlyRent}만`
                          : fmtMoney(listing.deposit)}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] text-slate-600">
                      {listing.location.dongName}, {Math.round(listing.areaM2 * 10) / 10}㎡, {listing.nearestStation.name}{" "}
                      {fmtDistance(listing.nearestStation.distanceM)}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {analyses.length > 0 ? (
            <section className="card card-pad">
              <h2 className="section-title">최근 분석</h2>
              <ul className="mt-2 space-y-1.5">
                {analyses.slice(0, 5).map((record) => (
                  <li key={record.id}>
                    <Link href={`/app/analyze/${record.id}`} className="block rounded-lg border border-line px-3 py-2 text-[12px] hover:bg-panel">
                      <span className="font-semibold text-navy-800">{record.title}</span>
                      <span className="ml-2 text-slate-500">{record.result.fit.score}점</span>
                      <span className="ml-2 text-slate-400">{record.createdAt.slice(0, 10)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}

      {step === "confirm" && extracted ? (
        <div className="space-y-3">
          <section className="card card-pad">
            <h2 className="section-title">추출 결과 확인</h2>
            <p className="mt-1 text-[12px] text-slate-500">
              자동 추출 값입니다. 틀린 값은 고쳐 주세요. 정확한 분석의 첫 단계입니다.
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="field-label">보증금 (만 원)</span>
                <input
                  type="number"
                  className="input"
                  value={extracted.deposit ?? ""}
                  onChange={(e) => updateExtracted({ deposit: e.target.value ? Number(e.target.value) : null })}
                />
              </label>
              <label className="block">
                <span className="field-label">월세 (만 원)</span>
                <input
                  type="number"
                  className="input"
                  value={extracted.monthlyRent ?? ""}
                  onChange={(e) => updateExtracted({ monthlyRent: e.target.value ? Number(e.target.value) : null })}
                />
              </label>
              <label className="block">
                <span className="field-label">전용면적 (㎡)</span>
                <input
                  type="number"
                  className="input"
                  value={extracted.areaM2 ?? ""}
                  onChange={(e) => updateExtracted({ areaM2: e.target.value ? Number(e.target.value) : null })}
                />
              </label>
              <label className="block">
                <span className="field-label">관리비 (만 원)</span>
                <input
                  type="number"
                  className="input"
                  value={extracted.maintenanceFee ?? ""}
                  onChange={(e) => updateExtracted({ maintenanceFee: e.target.value ? Number(e.target.value) : null })}
                />
              </label>
              <label className="block">
                <span className="field-label">매매 시세 (만 원, 선택)</span>
                <input
                  type="number"
                  className="input"
                  value={extracted.userKnown.marketSalePrice ?? ""}
                  onChange={(e) =>
                    updateExtracted({
                      userKnown: { ...extracted.userKnown, marketSalePrice: e.target.value ? Number(e.target.value) : undefined },
                    })
                  }
                />
              </label>
              <label className="block">
                <span className="field-label">선순위 채권, 채권최고액 (만 원)</span>
                <input
                  type="number"
                  className="input"
                  value={extracted.userKnown.seniorDebt ?? ""}
                  onChange={(e) =>
                    updateExtracted({
                      userKnown: { ...extracted.userKnown, seniorDebt: e.target.value ? Number(e.target.value) : undefined },
                    })
                  }
                />
              </label>
            </div>

            {extracted.specialTerms.length > 0 ? (
              <div className="mt-3 rounded-xl border border-line p-3">
                <p className="text-[12px] font-semibold text-slate-600">추출한 특약</p>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-[12px] text-slate-600">
                  {extracted.specialTerms.map((term) => (
                    <li key={term}>{term}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary" onClick={runAnalysis} disabled={busy}>
                {busy ? "분석 중..." : "이 정보로 분석하기"}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => { setStep("input"); setResult(null); }}>
                다시 입력
              </button>
            </div>
            {statusMessage ? <p className="mt-2 text-[12px] text-warn">{statusMessage}</p> : null}
          </section>
        </div>
      ) : null}

      {step === "result" && result ? (
        <ResultSections
          result={result}
          extracted={result.extracted}
          onSave={saveResult}
          saved={saved}
        />
      ) : null}
    </div>
  );
}
