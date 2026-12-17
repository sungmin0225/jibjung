"""집중(JibJung) 데모 헤드리스 브라우저 검증.
모바일(390x844)과 데스크톱(1280x800)에서 주요 흐름을 클릭하고 콘솔 오류를 수집한다.
사용: BASE_URL=http://127.0.0.1:3000 python3 scripts/e2e-check.py
"""
import json
import os
import sys
import time

from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3000")
OUT = os.environ.get("SHOT_DIR", "/workspace/downloads")
IGNORED_FRAGMENTS = [
    "favicon",
    "Download the React DevTools",
]

console_errors = []
page_errors = []
failed_requests = []


def attach(page):
    def on_console(msg):
        if msg.type != "error":
            return
        text = msg.text
        if any(fragment in text for fragment in IGNORED_FRAGMENTS):
            return
        console_errors.append({"url": page.url, "text": text})

    def on_page_error(error):
        page_errors.append({"url": page.url, "text": str(error)})

    def on_response(response):
        if response.status >= 400 and "/_next/" not in response.url:
            failed_requests.append({"url": page.url, "status": response.status, "target": response.url})

    page.on("console", on_console)
    page.on("pageerror", on_page_error)
    page.on("response", on_response)


def nav(page, href):
    locator = page.locator(f'nav[aria-label="주요 화면"] a[href="{href}"]')
    for index in range(locator.count()):
        if locator.nth(index).is_visible():
            locator.nth(index).click()
            return
    raise AssertionError(f"보이는 내비게이션 링크가 없습니다: {href}")


def shot(page, name):
    path = os.path.join(OUT, f"jibjung-preview-{name}.png")
    page.screenshot(path=path, full_page=False)
    return path


def check(condition, message):
    if not condition:
        raise AssertionError(message)


def run_mobile(browser, results):
    context = browser.new_context(
        viewport={"width": 390, "height": 844},
        device_scale_factor=2,
        is_mobile=True,
        has_touch=True,
        locale="ko-KR",
        timezone_id="Asia/Seoul",
    )
    page = context.new_page()
    attach(page)

    # 1) 랜딩
    page.goto(f"{BASE}/", wait_until="networkidle")
    check("집중" in page.content(), "랜딩에 서비스명이 없습니다")
    check(page.get_by_text("나에게 맞는지").count() > 0, "랜딩 차별점 문구가 없습니다")
    results["screens"].append(shot(page, "01-landing"))

    # 2) 30초 체험: 샘플 페르소나 선택 → 홈
    page.get_by_role("link", name="30초 체험 시작").click()
    page.get_by_role("button", name="사회초년생 1인 가구").first.click()
    page.wait_for_url("**/app?demo=persona-a", timeout=15000)
    page.wait_for_selector("text=이번 주 할 일 3가지", timeout=20000)
    page.wait_for_selector("text=이번 주 할 일 3가지", timeout=20000)
    time.sleep(1.5)
    actions = page.locator("article").filter(has_text="").count()
    results["home_actions_articles"] = actions
    check(page.get_by_text("반경 2km").count() > 0, "홈에 조건 요약이 없습니다")
    results["screens"].append(shot(page, "02-home"))
    results["home_action_texts"] = page.locator("section", has_text="이번 주 할 일 3가지").first.inner_text()[:400]

    # 3) 탐색
    nav(page, "/app/explore")
    page.wait_for_url("**/app/explore", timeout=15000)
    page.wait_for_selector("text=반경 탐색", timeout=15000)
    page.wait_for_selector(".leaflet-container", timeout=20000)
    time.sleep(1.5)
    count_before = page.get_by_test_id("listing-count").inner_text()
    page.locator("#explore-radius").focus()
    page.keyboard.press("ArrowRight")
    page.keyboard.press("ArrowRight")
    time.sleep(1.2)
    count_after = page.get_by_test_id("listing-count").inner_text()
    results["explore_counts"] = [count_before, count_after]
    markers = page.locator(".map-pin").count()
    results["map_markers"] = markers
    check(markers > 0, "지도에 매물 마커가 없습니다")
    results["screens"].append(shot(page, "03-explore"))

    # 매물 상세
    page.locator("a", has_text="자세히").first.click()
    page.wait_for_selector("text=위험 신호 요약", timeout=15000)
    time.sleep(0.8)
    results["screens"].append(shot(page, "03b-listing-detail"))

    # 4) 지원사업
    nav(page, "/app/programs")
    page.wait_for_url("**/app/programs", timeout=15000)
    page.wait_for_selector("text=자격 미달", timeout=15000)
    time.sleep(1)
    results["program_cards"] = page.locator("article").count()
    results["screens"].append(shot(page, "04-programs"))

    page.locator("h3").first.click()
    page.wait_for_selector("text=자격 판정 표", timeout=15000)
    page.wait_for_selector("text=3줄 요약", timeout=15000)
    page.get_by_role("button", name="희망", exact=True).click()
    time.sleep(1)
    results["screens"].append(shot(page, "04b-program-detail"))
    results["eligibility_rows"] = page.locator("table tbody tr").count()

    # 5) 매물 분석
    nav(page, "/app/analyze")
    page.wait_for_url("**/app/analyze", timeout=15000)
    page.wait_for_selector("text=샘플 매물로 분석해보기", timeout=15000)
    page.locator("button", has_text="㎡").first.click()
    page.wait_for_selector("text=추출 결과 확인", timeout=15000)
    page.get_by_role("button", name="이 정보로 분석하기").click()
    page.wait_for_selector("text=중개사에게 물어볼 질문", timeout=30000)
    time.sleep(1.2)
    results["risk_items"] = page.locator("text=확인 방법:").count()
    page.evaluate("window.scrollTo(0, 0)")
    time.sleep(0.6)
    results["screens"].append(shot(page, "05-analyze"))
    page.locator("text=3. 주의할 점").first.scroll_into_view_if_needed()
    time.sleep(0.6)
    results["screens"].append(shot(page, "05b-analyze-risks"))

    page.get_by_role("button", name="분석 결과 저장").click()
    page.wait_for_selector("text=저장됨", timeout=10000)

    # 6) 내 정보 화면과 서류 보관함
    nav(page, "/app/me")
    page.wait_for_url("**/app/me", timeout=15000)
    page.wait_for_selector("text=자격 프로필", timeout=15000)
    time.sleep(0.8)
    results["screens"].append(shot(page, "06-me"))

    page.goto(f"{BASE}/app/me/docs", wait_until="networkidle")
    page.wait_for_selector("text=서류 보관함", timeout=15000)
    results["screens"].append(shot(page, "07-docs"))

    context.close()


def run_desktop(browser, results):
    context = browser.new_context(viewport={"width": 1280, "height": 800}, locale="ko-KR", timezone_id="Asia/Seoul")
    page = context.new_page()
    attach(page)

    page.goto(f"{BASE}/app?demo=persona-b", wait_until="networkidle")
    page.wait_for_selector("text=이번 주 할 일 3가지", timeout=20000)
    time.sleep(1.5)
    results["screens"].append(shot(page, "08-desktop-home"))

    nav(page, "/app/explore")
    page.wait_for_url("**/app/explore", timeout=15000)
    page.wait_for_selector(".leaflet-container", timeout=20000)
    time.sleep(2)
    results["screens"].append(shot(page, "09-desktop-explore"))

    nav(page, "/app/programs")
    page.wait_for_url("**/app/programs", timeout=15000)
    page.wait_for_selector("text=자격 미달", timeout=15000)
    time.sleep(1)
    results["screens"].append(shot(page, "10-desktop-programs"))

    context.close()


def api_checks():
    import urllib.request

    def post(path, payload):
        request = urllib.request.Request(
            f"{BASE}{path}",
            data=json.dumps(payload).encode("utf-8"),
            headers={"content-type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(request, timeout=30) as response:
            return response.status, json.loads(response.read().decode("utf-8"))

    status, health = None, None
    with urllib.request.urlopen(f"{BASE}/api/health", timeout=20) as response:
        status = response.status
        health = json.loads(response.read().decode("utf-8"))

    analyze_status, analyze = post(
        "/api/analyze-listing",
        {
            "source": {"rawText": "전세 1억 3,500만 원, 23㎡, 8층, 관리비 12만 원, 특약: 현 시설 상태로 계약"},
            "extracted": {
                "dealType": "jeonse",
                "deposit": 13500,
                "monthlyRent": None,
                "salePrice": None,
                "areaM2": 23,
                "floor": "8층",
                "buildingType": "officetel",
                "maintenanceFee": 12,
                "moveInDate": None,
                "address": "신도림동",
                "specialTerms": ["현 시설 상태로 계약"],
                "userKnown": {},
            },
            "conditions": {
                "dealType": "jeonse",
                "anchors": ["st-sindorim"],
                "radiusKm": 2,
                "depositMax": 15000,
                "monthlyRentMax": 70,
                "salePriceMax": 50000,
                "rooms": "any",
                "areaMin": None,
                "areaMax": None,
                "buildingTypes": ["officetel", "villa"],
                "moveInBy": "2027-03-31",
                "priorities": ["station"],
            },
            "profile": {
                "birthYear": 1999,
                "householdType": "single",
                "marriageStatus": "single",
                "marriageYear": None,
                "incomeBand": {"self": "band_3", "combined": None},
                "assetBand": "band_2",
                "carValueBand": "none",
                "isHomeless": True,
                "homelessYears": 2,
                "residenceRegion": "서울",
                "workRegion": "서울",
                "subscriptionAccount": "yes",
                "specialFlags": [],
                "applicationDate": "2026-12-31",
            },
        },
    )

    ssrf_status, ssrf = post("/api/og-preview", {"url": "http://127.0.0.1:3000/"})
    localhost_status, localhost = post("/api/og-preview", {"url": "https://localhost/"})

    return {
        "health": {"status": status, "body": health},
        "analyze": {
            "status": analyze_status,
            "mode": analyze.get("mode"),
            "fitScore": analyze.get("result", {}).get("fit", {}).get("score"),
            "risks": len(analyze.get("result", {}).get("risks", [])),
            "questions": len(analyze.get("result", {}).get("questions", [])),
            "loan": len(analyze.get("result", {}).get("loan", [])),
        },
        "ssrf_http": {"status": ssrf_status, "reason": ssrf.get("reason")},
        "ssrf_localhost": {"status": localhost_status, "reason": localhost.get("reason")},
    }


def main():
    results = {"screens": []}
    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            run_mobile(browser, results)
            run_desktop(browser, results)
        finally:
            browser.close()

    results["api"] = api_checks()
    results["console_errors"] = console_errors
    results["page_errors"] = page_errors
    results["failed_requests"] = failed_requests
    print(json.dumps(results, ensure_ascii=False, indent=2))

    problems = []
    if console_errors:
        problems.append(f"콘솔 오류 {len(console_errors)}건")
    if page_errors:
        problems.append(f"페이지 오류 {len(page_errors)}건")
    if failed_requests:
        problems.append(f"실패한 요청 {len(failed_requests)}건")
    if problems:
        print("FAIL: " + ", ".join(problems), file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
