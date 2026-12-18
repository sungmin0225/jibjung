import Image from "next/image";
import Link from "next/link";
import { PersonaChoices } from "@/components/landing/PersonaChoices";
import { Logo } from "@/components/common/Logo";
import { DISCLAIMER_TEXT } from "@/lib/constants";

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-white">
      <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-5">
          <Logo href="/" size="sm" />
          <nav className="flex items-center gap-3 text-[13px] text-slate-600">
            <Link href="/about" className="hover:text-amber-700">
              서비스 소개
            </Link>
            <Link href="/app" className="btn btn-sm border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100">
              체험 화면
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="brand-glow relative overflow-hidden bg-navy-900 text-white">
          <div className="mx-auto max-w-5xl px-5 pb-14 pt-14 sm:pb-16 sm:pt-16 md:pb-20 md:pt-20">
            <div className="grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto]">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-amber-200">
                  <span className="flex items-center gap-1" aria-hidden>
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                    <span className="h-1.5 w-1.5 rounded-full bg-mint-400" />
                    <span className="h-1.5 w-1.5 rounded-full bg-azure-400" />
                  </span>
                  내 집 찾기에 집중
                </p>
                <h1 className="mt-4 text-[28px] font-extrabold leading-[1.35] tracking-tight sm:text-[38px]">
                  매물 앱은 매물을 보여주고,
                  <br />
                  집중은 <span className="text-amber-300">나에게 맞는지</span>를 보여줍니다.
                </h1>
                <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-navy-100 sm:text-[15px]">
                  기존 매물 중심 앱과 달리, 내 조건을 한 번 입력하면 나를 중심으로 집과 지원사업이 모입니다.
                  반경 탐색, 자격 판정, 매물 분석, 이번 주 할 일까지 한 화면에서 이어집니다.
                </p>

                <div className="mt-7 flex flex-col gap-2 sm:flex-row">
                  <a href="#start" className="btn btn-accent">
                    30초 체험 시작
                  </a>
                  <Link href="/onboarding" className="btn border-white/25 bg-white/5 text-white hover:bg-white/15">
                    내 조건으로 시작 (1분)
                  </Link>
                </div>
              </div>

              <div className="order-first flex justify-center md:order-none">
                <div className="relative">
                  <div className="absolute -inset-8 rounded-full bg-amber-400/20 blur-3xl" aria-hidden />
                  <div className="absolute -inset-4 rounded-[40%] bg-mint-400/15 blur-2xl" aria-hidden />
                  <Image
                    src="/brand/jibjung-logo.png"
                    alt="집중 로고"
                    width={512}
                    height={512}
                    className="relative w-28 sm:w-36 md:w-60 lg:w-64"
                  />
                </div>
              </div>
            </div>

            <div id="start" className="mt-8 scroll-mt-20 rounded-2xl border border-white/15 bg-white/5 p-4 backdrop-blur-sm">
              <p className="mb-3 text-[12px] font-semibold text-amber-100">
                샘플 페르소나로 바로 시작하려면 하나를 고르세요. 가입이 필요 없습니다.
              </p>
              <div className="mt-3">
                <PersonaChoices />
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-5 py-10">
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { title: "가입 없음", body: "조건은 내 브라우저에만 저장됩니다. 서버에 저장하지 않습니다.", accent: "bg-amber-400" },
              { title: "판정은 규칙, 설명은 AI", body: "자격과 대출 한도는 규칙 엔진이 계산하고 AI는 근거와 함께 설명합니다.", accent: "bg-mint-400" },
              { title: "다음 행동 3가지", body: "정보를 나열하지 않고 이번 주에 할 일로 끝냅니다.", accent: "bg-azure-400" },
            ].map((item) => (
              <div key={item.title} className="card card-pad card-interactive">
                <span className={`mb-2 block h-1.5 w-8 rounded-full ${item.accent}`} aria-hidden />
                <p className="text-sm font-bold text-navy-900">{item.title}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-slate-600">{item.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 card card-pad">
            <h2 className="section-title">이렇게 움직입니다</h2>
            <ol className="mt-3 space-y-3 text-[13px] leading-relaxed text-slate-600">
              <li className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[11px] font-bold text-amber-800">
                  1
                </span>
                기준역과 반경, 예산, 나이와 소득 구간을 입력합니다.
              </li>
              <li className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[11px] font-bold text-amber-800">
                  2
                </span>
                조건에 맞는 샘플 매물을 지도에서 반경별로 확인하고 시세와 비교합니다. 탐색 화면에서 중심역은 칩을 눌러 바로
                바꿀 수 있습니다.
              </li>
              <li className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[11px] font-bold text-amber-800">
                  3
                </span>
                청년 버팀목, 신혼부부 전세자금, 공공임대 같은 지원사업의 자격을 조건별로 판정합니다.
              </li>
              <li className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[11px] font-bold text-amber-800">
                  4
                </span>
                어느 앱에서 본 매물이든 링크나 설명을 붙여넣으면 위험 신호와 중개사 질문을 정리합니다.
              </li>
            </ol>
          </div>

          <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-[13px] font-bold text-amber-800">집중이 지키는 선</p>
            <p className="mt-1 text-[12px] leading-relaxed text-amber-800/90">
              자격과 한도는 규칙 엔진이 계산하고 AI는 그 근거를 설명만 합니다. 단정하지 않고, 확인해야 할 항목과 확인 방법을
              함께 보여줍니다. 모든 매물은 데모용 가상 데이터입니다.
            </p>
          </div>

          <p className="mt-6 text-[11px] leading-relaxed text-slate-500">
            데이터 출처: 주택도시기금(국토교통부) 상품안내, 국토교통부 실거래가 공개시스템, 한국부동산원 청약홈,
            한국토지주택공사, OpenStreetMap contributors. 모든 매물은 데모용 가상 데이터입니다.
          </p>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-400">{DISCLAIMER_TEXT}</p>
        </section>
      </main>
    </div>
  );
}
