"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { DemoBadge, FitBadge, NewBadge } from "@/components/common/Badges";
import { Disclaimer } from "@/components/common/Disclaimer";
import { useAppData } from "@/lib/hooks/useAppData";
import { useAppStore } from "@/lib/store/useAppStore";
import { BUILDING_LABELS, DEAL_LABELS, fmtArea, fmtDistance, fmtMoney, fmtMoneyShort } from "@/lib/format";
import { fitScore } from "@/lib/rules/score";
import { passesHardFilters } from "@/lib/rules/filter";
import { DISCLAIMER_TEXT } from "@/lib/constants";

export default function ListingDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const { data } = useAppData();
  const conditions = useAppStore((s) => s.conditions);
  const savedListings = useAppStore((s) => s.savedListings);
  const toggleSavedListing = useAppStore((s) => s.toggleSavedListing);

  if (!data) return <div className="p-6 text-sm text-slate-500">매물을 불러오는 중입니다.</div>;
  const listing = data.listings.find((l) => l.id === id);
  if (!listing) {
    return (
      <div className="p-6">
        <p className="text-sm text-slate-600">매물을 찾을 수 없습니다.</p>
        <Link href="/app/explore" className="btn btn-secondary btn-sm mt-3">
          탐색으로 돌아가기
        </Link>
      </div>
    );
  }

  const { distanceKm } = passesHardFilters(listing, conditions, data.stations);
  const market = data.stats.find(
    (s) => s.stationId === listing.anchorStationId && s.buildingType === listing.buildingType && s.dealType === listing.dealType,
  );
  const fit = fitScore(listing, conditions, distanceKm, market ?? null);
  const saleRatio =
    listing.marketSalePriceRef && listing.deposit > 0 ? Math.round((listing.deposit / listing.marketSalePriceRef) * 100) : null;
  const saved = savedListings.includes(listing.id);

  const riskNotes: Array<{ title: string; body: string; level: "high" | "medium" | "low" }> = [];
  if (listing.scenarioTags.includes("high_jeonse_ratio")) {
    riskNotes.push({
      title: "전세가율 확인 필요",
      body: `참고 매매 시세 ${fmtMoney(listing.marketSalePriceRef ?? 0)} 대비 보증금 비율이 ${saleRatio ?? "?"}%입니다. 등기부등본과 시세를 함께 확인하세요.`,
      level: "high",
    });
  }
  if (listing.scenarioTags.includes("violation_building")) {
    riskNotes.push({
      title: "위반건축물 표시 의심",
      body: "건축물대장에서 위반건축물 표시를 확인해야 합니다. 대출과 보증보험이 제한될 수 있습니다.",
      level: "high",
    });
  }
  if (listing.scenarioTags.includes("special_term_risk")) {
    riskNotes.push({ title: "특약 문구 주의", body: listing.specialTerms[0] ?? "특약 문구를 확인하세요.", level: "medium" });
  }
  if (listing.scenarioTags.includes("high_fee")) {
    riskNotes.push({ title: "관리비 높은 편", body: `관리비 ${listing.maintenanceFee}만 원입니다. 포함 항목을 확인하세요.`, level: "low" });
  }
  if (listing.scenarioTags.includes("low_price_vs_market")) {
    riskNotes.push({ title: "시세보다 낮은 보증금", body: "저렴한 이유를 중개사에게 확인해야 합니다.", level: "medium" });
  }
  if (riskNotes.length === 0) {
    riskNotes.push({ title: "두드러진 위험 신호 없음", body: "그래도 계약 전 등기부등본과 건축물대장 확인은 필요합니다.", level: "low" });
  }

  return (
    <div className="px-4 py-4 lg:px-0">
      <div className="mb-3 flex items-center gap-2">
        <Link href="/app/explore" className="btn btn-ghost btn-sm">
          ← 탐색
        </Link>
        {listing.publishedOffsetDays <= 2 ? <NewBadge /> : null}
        <DemoBadge />
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-3">
          <section className="card card-pad">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xl font-extrabold text-navy-900">
                  {listing.dealType === "sale"
                    ? fmtMoney(listing.salePrice ?? 0)
                    : listing.dealType === "monthly"
                      ? `보증금 ${fmtMoney(listing.deposit)} / 월세 ${listing.monthlyRent}만 원`
                      : `전세 ${fmtMoney(listing.deposit)}`}
                </p>
                <p className="mt-1 text-[12px] text-slate-600">
                  {BUILDING_LABELS[listing.buildingType]} {DEAL_LABELS[listing.dealType]} {fmtArea(listing.areaM2)}
                </p>
                <p className="text-[12px] text-slate-500">
                  {listing.location.dongName}, {listing.floor}층 / {listing.totalFloors}층, {listing.builtYear}년 사용승인
                </p>
                <p className="text-[12px] text-slate-500">
                  {listing.nearestStation.name} {fmtDistance(listing.nearestStation.distanceM)}, 입주{" "}
                  {listing.moveIn.type === "immediate" ? "즉시" : listing.moveIn.date}
                </p>
              </div>
              <FitBadge score={fit.score} />
            </div>

            <div className="mt-3 flex flex-wrap gap-1">
              {fit.chips.map((chip, index) => (
                <span key={`${chip}-${index}`} className="chip">
                  {chip}
                </span>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 text-[12px] sm:grid-cols-4">
              <div className="rounded-lg bg-[#f7f9fc] p-2">
                <p className="text-slate-500">관리비</p>
                <p className="font-semibold text-navy-800">{listing.maintenanceFee}만 원</p>
              </div>
              <div className="rounded-lg bg-[#f7f9fc] p-2">
                <p className="text-slate-500">방</p>
                <p className="font-semibold text-navy-800">{listing.rooms}개</p>
              </div>
              <div className="rounded-lg bg-[#f7f9fc] p-2">
                <p className="text-slate-500">거리</p>
                <p className="font-semibold text-navy-800">{fmtDistance(listing.nearestStation.distanceM)}</p>
              </div>
              <div className="rounded-lg bg-[#f7f9fc] p-2">
                <p className="text-slate-500">전세가율 참고</p>
                <p className="font-semibold text-navy-800">{saleRatio !== null ? `${saleRatio}%` : "확인 필요"}</p>
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                className={`btn btn-sm ${saved ? "btn-selected" : "btn-secondary"}`}
                aria-pressed={saved}
                onClick={() => toggleSavedListing(listing.id)}
              >
                {saved ? "찜함" : "찜하기"}
              </button>
              <Link href={`/app/analyze?listing=${listing.id}`} className="btn btn-primary btn-sm">
                AI 정밀 분석
              </Link>
            </div>
          </section>

          <section className="card card-pad">
            <h2 className="section-title">이 매물의 설명</h2>
            <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-slate-700">{listing.description}</p>
            {listing.specialTerms.length > 0 ? (
              <div className="mt-3 rounded-xl border border-line p-3">
                <p className="text-[12px] font-semibold text-slate-600">특약</p>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-[12px] text-slate-600">
                  {listing.specialTerms.map((term) => (
                    <li key={term}>{term}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>

          <section className="card card-pad">
            <h2 className="section-title">위험 신호 요약</h2>
            <ul className="mt-2 space-y-2">
              {riskNotes.map((note) => (
                <li key={note.title} className="rounded-xl border border-line p-3">
                  <div className="flex items-center gap-2">
                    <span className={note.level === "high" ? "badge badge-danger" : note.level === "medium" ? "badge badge-warn" : "badge badge-neutral"}>
                      {note.level === "high" ? "높음" : note.level === "medium" ? "중간" : "낮음"}
                    </span>
                    <p className="text-[13px] font-semibold text-navy-900">{note.title}</p>
                  </div>
                  <p className="mt-1 text-[12px] leading-relaxed text-slate-600">{note.body}</p>
                </li>
              ))}
            </ul>
          </section>

          <Disclaimer text={DISCLAIMER_TEXT} compact />
        </div>

        <aside className="min-w-0 space-y-3">
          <section className="card card-pad">
            <h2 className="section-title">같은 유형 참고 시세</h2>
            {market ? (
              <>
                <p className="mt-2 text-[13px] text-slate-600">
                  {BUILDING_LABELS[market.buildingType]} {DEAL_LABELS[market.dealType]} 중위값{" "}
                  <strong className="text-navy-800">{fmtMoneyShort(market.medianDeposit)}</strong>
                </p>
                <div className="mt-2 h-2 w-full rounded-full bg-[#eef1f6]">
                  <div
                    className="h-2 rounded-full bg-navy-600"
                    style={{
                      width: `${Math.min(100, Math.round(((listing.deposit || listing.salePrice || 0) / Math.max(1, market.medianDeposit)) * 100))}%`,
                    }}
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  표본 {market.sampleCount}건, 기준일 {market.asOf}. 개별 매물의 감정가가 아닙니다.
                </p>
              </>
            ) : (
              <p className="mt-2 text-[12px] text-slate-500">같은 유형 통계가 없습니다.</p>
            )}
          </section>

          <section className="card card-pad">
            <h2 className="section-title">이 매물로 할 수 있는 일</h2>
            <ul className="mt-2 space-y-1.5 text-[12px] text-slate-600">
              <li>AI 정밀 분석으로 예상 대출과 자기자금, 중개사 질문을 확인합니다.</li>
              <li>찜해 두면 홈 브리핑에 위험 확인 후보로 올라갑니다.</li>
              <li>지원사업 탭에서 이 보증금으로 쓸 수 있는 대출을 확인합니다.</li>
            </ul>
            <Link href="/app/programs" className="btn btn-secondary btn-sm mt-3 w-full">
              지원사업 보기
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
