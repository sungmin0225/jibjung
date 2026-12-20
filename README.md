# 집중 (Zip-ing)

내 집 찾기에 집중. 내 주거 조건을 한 번 입력하면 나를 중심으로 매물과 주택 지원사업이 모여, 반경 탐색, 자격 판정, 매물 분석, 다음 행동 브리핑까지 안내하는 주거 탐색 웹앱 MVP입니다.

## 핵심 원칙

- **판정은 규칙, 설명은 AI**: 자격 판정과 대출 한도, 적합도 점수, 위험 신호는 `lib/rules`의 규칙 엔진이 계산합니다. LLM은 그 결과를 바꾸지 못하고 설명만 덧붙입니다.
- **키 없이도 끝까지 동작**: `GEMINI_API_KEY`가 없으면 네 기능 모두 규칙 기반으로 동작하고 화면에 `규칙 기반` 배지가 표시됩니다.
- **서버에 사용자 데이터 저장 없음**: 조건과 자격 프로필은 브라우저 localStorage에만 저장합니다. AI 호출에는 구간 값만 보냅니다.
- **데모 매물**: 실제 단지명, 번지, 동호수를 쓰지 않은 가상 매물 250건입니다. 모든 카드에 `데모 샘플` 배지가 붙습니다.

## 브랜드

- **로고**: 시안 1번 `모던 맵 멀티` — 딥 네이비 라운드 타일 위에 앰버 골드 집 모양 핀(가운데)을 중심으로 민트·스카이 블루 핀이 뒤로 겹쳐 있는 3D 지도 핀 클러스터. 원본은 `downloads/jibjung-logo-multi-1.png`이고, `scripts/gen-brand-assets.py`가 규격별 파일을 만든다.
  - 헤더·랜딩: `components/common/Logo.tsx`가 `/brand/jibjung-logo.png`(512×512)를 워드마크 `집중 Zip-ing`과 함께 쓴다.
  - 파비콘·앱 아이콘: `app/favicon.ico`, `app/icon.png`(192), `app/apple-icon.png`(180, 둥근 모서리를 네이비로 채움), `app/manifest.ts`, `public/brand/icon-192.png`, `public/brand/icon-maskable-512.png`
  - 공유 이미지: `app/opengraph-image.png`(1200×630)와 `app/opengraph-image.alt.txt`. `npm run gen:brand`로 다시 만든다.
- **색**: 딥 네이비 `#0F172A` / `#1E293B` 바탕, 메인 포인트 앰버 골드 `#F59E0B` / `#FBBF24`, 서브 포인트 민트 `#2DD4BF`(로고 중간 핀)와 스카이 블루 `#38BDF8`(로고 뒤 핀). 토큰은 `app/globals.css`의 `@theme`에 있습니다.
- **질감**: 카드·버튼·배지는 둥근 모서리와 부드러운 그림자, 위에서 빛을 받는 얇은 하이라이트로 3D 클레이 결을 살립니다. 카드 20px, 버튼 12px, 칩·배지는 알약형입니다.
- **대비 규칙**: 앰버 골드 바탕 위 글씨는 딥 네이비, 흰 바탕 위 강조 글씨는 딥 앰버 `#B45309`(또는 `#92400E`)를 씁니다. 밝은 배경에 노란 글씨를 직접 얹지 않습니다.

## 실행

```bash
npm install
npm run dev        # 개발 서버 http://localhost:3000
npm run build      # 프로덕션 빌드
npm start          # 프로덕션 서버
npm test           # 규칙 엔진, 추출기, 스키마 단위 테스트 (vitest)
npm run typecheck  # 타입 검사
npm run gen:samples  # 샘플 매물과 시세 통계 재생성
npm run gen:stations # 전국 도시철도 역 데이터셋(lib/data/stations-korea.json) 재생성
npm run gen:brand    # 확정 로고에서 파비콘·앱 아이콘·OG 이미지 재생성 (Pillow 필요)
```

## 환경변수 (모두 선택)

| 변수 | 기본값 | 설명 |
|---|---|---|
| `LLM_PROVIDER` | `gemini` | `mock`으로 강제하면 항상 규칙 모드 |
| `GEMINI_API_KEY` | 없음 | 없으면 규칙 기반 모드 |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | 무료 티어에서 운영 가능한 경량 모델 |
| `AI_DAILY_LIMIT` | `200` | 하루 LLM 호출 상한, 초과 시 규칙 모드 |
| `NEXT_PUBLIC_TILE_URL` | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | 지도 타일 교체 |
| `NEXT_PUBLIC_TILE_ATTRIBUTION` | `© OpenStreetMap contributors` | 타일 출처 표기 |
| `NEXT_PUBLIC_SITE_URL` | Vercel 환경이면 자동 도메인, 로컬은 `http://localhost:3000` | OG 이미지·메타데이터의 절대 주소 기준 |

`.env.example`를 참고하세요. 키는 서버 전용이며 클라이언트로 노출되지 않습니다.

## 화면

| 경로 | 내용 |
|---|---|
| `/` | 랜딩, 샘플 페르소나 3종으로 30초 체험 |
| `/onboarding` | 3단계 조건 입력 (모름 허용) |
| `/app` | 홈 브리핑, 이번 주 할 일 3가지 |
| `/app/explore` | 기준역 반경 탐색, 지도와 리스트, 시세 패널. 상단 중심 위치 칩에서 역을 검색해 고르거나, 빠른 선택 칩·지도 클릭으로 중심을 바꿉니다 |
| `/app/explore/[id]` | 매물 상세와 위험 신호 요약 |
| `/app/programs` | 지원사업 추천, 내 공고 보드(칸반) |
| `/app/programs/[id]` | 자격 판정 표, 3줄 요약, 서류 체크리스트 |
| `/app/analyze` | 링크 또는 텍스트 매물 분석, 5개 섹션 결과 |
| `/app/me` | 조건과 자격 프로필, 데이터 내보내기와 삭제 |
| `/app/me/docs` | 서류 보관함 (메타데이터만) |
| `/app/notifications` | 신규 매물, 마감 임박, 서류 만료 |
| `/about` | 서비스 소개, AI 스택, 데이터 출처, 면책 |

## API

| 경로 | 설명 |
|---|---|
| `POST /api/og-preview` | https 단일 URL의 메타데이터만 읽기 (SSRF 방지: 사설 IP, localhost, 443 외 포트 차단, 4초 타임아웃, 512KB 제한) |
| `POST /api/analyze-listing` | 규칙 엔진 계산 + AI 설명. zod 검증 실패나 키 없음이면 규칙 결과로 폴백 |
| `POST /api/match-programs` | 지원사업 자격 판정과 3줄 요약 |
| `POST /api/briefing` | 행동 후보 중 3개 선정 (AI는 후보 밖의 행동을 만들 수 없음) |
| `GET /api/health` | 모드(llm/rules), 데이터 기준일, 건수 |

서버 메모리 기반 레이트 리밋(분당 15회, 하루 100회)이 걸려 있습니다.

## 데이터

- `public/data/listings/sample.json`: 가상 매물 250건 (기준역 5곳 x 50건). 위험 시나리오 태그 약 41%.
- `public/data/programs/programs.json`: 지원사업 18건. 정책대출 4종은 2026-12-18 주택도시기금 공식 상품안내 값이고, 공고형 항목은 데모용 샘플입니다.
- `public/data/trades/stats.json`: 반경 시세 참고 통계 (데모).
- `public/data/stations.json`: 데모 매물·시세가 붙은 대표 기준역 5곳(신도림, 영등포구청, 당산, 사당, 홍대입구)의 메타데이터.
- `lib/data/stations-korea.json`: 전국 도시철도 859개 역의 이름·지역·노선·위경도. `scripts/build-korean-stations.mjs`가 CC0 원본([nemorize gist](https://gist.github.com/nemorize/ac5f39ff62b6bf82dc496d10c69b2b46))을 정규화하고 빠진 주요 역을 보충해 만든다. 같은 이름의 역은 `교대 (서울 2, 3호선)` / `교대 (부산 1호선, 동해선)`처럼 도시·노선으로 구분한다.
- `public/data/docs.json`, `meta.json`: 서류 사전, 기준일과 출처.

정책대출 4종의 기준값은 `tests/rules.loan.test.ts`와 `tests/rules.eligibility.test.ts`에서 검증합니다. 순자산 기준은 2026-12-31 접수분까지 3억 4,500만 원(전월세), 2027-01-01 접수분부터 3억 7,400만 원으로 자동 분기합니다.

## 검증

- 단위 테스트 57건 (`npm test`)
- `npm run build` 성공
- 헤드리스 브라우저 검증: `BASE_URL=http://127.0.0.1:3000 SHOT_DIR=/workspace/downloads python3 scripts/e2e-check.py`
  - 모바일 390x844와 데스크톱 1280x800에서 랜딩, 30초 체험, 홈, 탐색(반경 변경, 중심역 칩 전환, 지도에서 중심 고르기), 지원사업(판정 표, 희망 표시), 매물 분석(샘플, 요약 문구, 결과 저장), 내 정보, 서류 보관함을 클릭으로 확인
  - 브랜드 토큰 검증: 랜딩 CTA 배경 `#F59E0B`와 글씨 `#0F172A`, 지도 핀 `#FBBF24`, 기준역 마커 앰버 링을 계산된 스타일로 확인
  - 콘솔 오류 0건, 페이지 오류 0건, 실패한 요청 0건
  - 스크린샷은 `jibjung-preview-*.png`로 저장

## 면책

집중이 제공하는 매물 정보, 시세, 지원사업 매칭, AI 분석은 참고용 정보입니다. 지원사업의 자격과 조건은 각 기관의 공고 원문이 최종 기준이며, 대출 가능 여부와 한도는 금융기관과 보증기관 심사에 따라 달라집니다. 계약과 신청에 관한 최종 판단과 책임은 이용자에게 있습니다. 데모 샘플 매물은 공공 실거래 통계를 바탕으로 만든 가상 매물이며 실제로 거래할 수 없습니다.
