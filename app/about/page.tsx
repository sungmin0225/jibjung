import Link from "next/link";
import { Logo } from "@/components/common/Logo";
import { DISCLAIMER_TEXT } from "@/lib/constants";
import { META } from "@/lib/data/server";

export const metadata = {
  title: "집중 (JibJung) 소개와 데이터 출처",
};

export default function AboutPage() {
  return (
    <div className="min-h-dvh bg-white">
      <header className="border-b border-line">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <Logo href="/" size="sm" />
          <Link href="/app" className="btn btn-secondary btn-sm">
            체험하기
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6">
        <h1 className="text-2xl font-extrabold text-navy-900">집중 (JibJung)</h1>
        <p className="mt-1 text-[13px] text-slate-500">내 집 찾기에 집중</p>

        <section className="mt-5 card card-pad">
          <h2 className="section-title">무엇을 하는 서비스인가요</h2>
          <p className="mt-2 text-[13px] leading-relaxed text-slate-700">
            처음 집을 구하는 사람은 부동산 앱과 공공기관 공고 사이를 오가며 판단을 혼자 해야 합니다. 집중은 기준역과
            반경, 예산, 자격 정보를 한 번만 입력하면 조건에 맞는 매물과 참고 시세를 지도로 보여주고, 공공임대와 전세자금대출,
            청약 같은 지원사업을 적합도 순으로 정리합니다. 어느 앱에서 본 매물이든 링크나 설명을 붙여넣으면 적합도,
            예상 대출과 자기자금, 주의할 점, 준비 서류, 중개사에게 물어볼 질문을 한 번에 확인할 수 있습니다.
          </p>
          <p className="mt-2 text-[13px] leading-relaxed text-slate-700">
            매물 재고를 늘리는 대신, 이미 공개된 정보를 내 조건으로 해석하는 판단 레이어에 집중합니다. 자격 판정과
            계산은 규칙 엔진이 하고 AI는 근거와 함께 설명만 하도록 설계했습니다.
          </p>
        </section>

        <section className="mt-4 card card-pad">
          <h2 className="section-title">3분 체험 순서</h2>
          <ol className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-slate-700">
            <li>1. 랜딩에서 샘플 페르소나를 하나 고르거나 내 조건으로 시작합니다.</li>
            <li>2. 홈에서 이번 주 할 일 3가지를 확인합니다.</li>
            <li>3. 탐색에서 상단 중심 위치 칩으로 기준역을 바로 바꾸거나, 반경 슬라이더를 움직여 지도와 매물이 바뀌는 것을 봅니다. NEW 배지는 신규 매물입니다.</li>
            <li>4. 지원에서 공고 하나를 열어 자격 판정 표를 보고 희망을 눌러 체크리스트를 켭니다.</li>
            <li>5. 분석에서 샘플 매물로 분석해보기를 누르면 위험 신호와 질문 리스트가 나옵니다.</li>
          </ol>
        </section>

        <section className="mt-4 card card-pad">
          <h2 className="section-title">AI 스택과 신뢰성 설계</h2>
          <table className="mt-2 w-full text-[12px]">
            <tbody>
              {[
                ["LLM", "Google Gemini API, 기본 모델 gemini-3.5-flash-lite (환경변수로 교체)"],
                ["구조화 출력", "JSON Schema 기반 응답과 zod 재검증, 실패 시 1회 재시도 후 규칙 폴백"],
                ["판정", "자격, 대출 한도, 점수, 위험 신호는 모두 규칙 엔진이 계산"],
                ["환각 방지", "입력 밖 사실 금지, 근거 ref 존재 검사, 단정 표현 완화, 확인 필요 표시"],
                ["비용 관리", "일일 호출 상한, 429 응답 시 즉시 규칙 모드, 결과 캐시"],
                ["프론트와 인프라", "Next.js App Router, TypeScript, Tailwind CSS, Leaflet과 OpenStreetMap, Zustand"],
              ].map(([key, value]) => (
                <tr key={key} className="border-b border-line/70 align-top">
                  <th className="w-28 py-2 pr-2 text-left font-semibold text-navy-800">{key}</th>
                  <td className="py-2 text-slate-600">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[11px] text-slate-500">
            API 키가 없으면 네 기능 모두 규칙 기반으로 동작하고 화면에 규칙 기반 배지가 표시됩니다.
          </p>
        </section>

        <section className="mt-4 card card-pad">
          <h2 className="section-title">데이터 출처와 기준일</h2>
          <p className="mt-1 text-[12px] text-slate-600">
            매물 데이터 {META.listingsAsOf}, 시세 통계 {META.tradesAsOf}, 지원사업 {META.programsAsOf}, 대출 금리 확인일{" "}
            {META.loanRatesVerifiedAt}
          </p>
          <ul className="mt-2 space-y-1 text-[12px]">
            {META.sources.map((source) => (
              <li key={source.name} className="flex flex-wrap gap-1">
                <a href={source.url} target="_blank" rel="noreferrer noopener" className="font-semibold text-navy-700 underline">
                  {source.name}
                </a>
                <span className="text-slate-500">- {source.usage}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
            지도 타일은 OpenStreetMap 표준 타일을 사용하며 지도 위에 © OpenStreetMap contributors를 표시합니다. 데모
            규모로만 사용하고 프리페치나 오프라인 저장을 하지 않습니다.
          </p>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
            2027년 1월 1일부터 전월세자금 순자산 기준이 3억 7,400만 원, 구입자금이 5억 3,900만 원으로 오릅니다. 집중은
            접수 예정일에 따라 기준을 자동으로 나눠 계산합니다.
          </p>
        </section>

        <section className="mt-4 card card-pad">
          <h2 className="section-title">면책 고지</h2>
          <p className="mt-2 text-[12px] leading-relaxed text-slate-600">{DISCLAIMER_TEXT}</p>
        </section>

        <section className="mt-4 card card-pad">
          <h2 className="section-title">개인정보 처리</h2>
          <ul className="mt-2 space-y-1 text-[12px] leading-relaxed text-slate-600">
            <li>입력한 조건과 자격 프로필은 브라우저 localStorage에만 저장합니다.</li>
            <li>AI 호출에는 소득과 자산을 구간 값으로만 보내고, 이름과 연락처는 보내지 않습니다.</li>
            <li>매물 링크는 사용자가 요청한 한 페이지의 제목과 설명만 읽고 본문을 저장하지 않습니다.</li>
            <li>서류 보관함은 서류 이름과 발급일만 저장하며 파일은 업로드받지 않습니다.</li>
            <li>내 정보에서 데이터 내보내기와 전체 삭제를 언제든 할 수 있습니다.</li>
          </ul>
        </section>
      </main>
    </div>
  );
}
