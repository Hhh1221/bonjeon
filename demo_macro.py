import argparse
import sys
import time
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeout

DEFAULT_BASE_URL = "https://bonjeon-pi.vercel.app"
VIEWPORT = {"width": 1280, "height": 720}

# 실제 저장소(9c197ae) 데이터 기준 유효 경로
ROUTE_CATEGORY = "/category/places-cafes"  # 카페 및 베이커리 (18개 브랜드)
ROUTE_BRAND = "/brand/b557293f-367b-434c-88a3-cf06f963bd3d"  # 메가커피
ROUTE_QUESTION = "/q/cafes-best-general"  # "카페 프랜차이즈 순위 알려줘"

QUOTA_MARKERS = (
    "호출 한도를 모두 썼습니다",
    "호출 한도를 넘었습니다",
    "질문 기록을 열 수 없습니다",
)


OVERLAY_AND_CURSOR_JS = r"""
(() => {
  if (document.getElementById('__demo_style__')) return;
  const style = document.createElement('style');
  style.id = '__demo_style__';
  style.textContent = `
    #__demo_cursor__ {
      position: fixed;
      top: 0;
      left: 0;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: rgba(31, 77, 62, 0.28);
      border: 2.5px solid #1F4D3E;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
      pointer-events: none;
      z-index: 999999;
      transform: translate(-50%, -50%);
      transition: left 0.45s cubic-bezier(0.22, 1, 0.36, 1),
                  top 0.45s cubic-bezier(0.22, 1, 0.36, 1),
                  transform 0.15s ease;
    }
    #__demo_cursor__.clicking {
      transform: translate(-50%, -50%) scale(0.75);
      background: rgba(31, 77, 62, 0.55);
    }
    .__demo_hl__ {
      outline: 3px solid #1F4D3E !important;
      outline-offset: 4px !important;
      box-shadow: 0 0 0 8px rgba(31, 77, 62, 0.16) !important;
      border-radius: 10px !important;
      transition: box-shadow 0.25s ease, outline-color 0.25s ease !important;
    }
    #__demo_banner__ {
      position: fixed;
      top: 18px;
      left: 50%;
      transform: translateX(-50%);
      padding: 10px 22px;
      border-radius: 999px;
      background: rgba(20, 32, 28, 0.92);
      color: #fff;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 15px;
      font-weight: 600;
      z-index: 1000000;
      box-shadow: 0 8px 24px rgba(0,0,0,0.25);
    }
  `;
  document.head.appendChild(style);

  const cursor = document.createElement('div');
  cursor.id = '__demo_cursor__';
  cursor.style.left = (window.innerWidth / 2) + 'px';
  cursor.style.top = '180px';
  document.body.appendChild(cursor);
})();
"""


def inject_helpers(page):
    try:
        page.evaluate(OVERLAY_AND_CURSOR_JS)
    except Exception:
        pass


def show_countdown(page, seconds=0):
    inject_helpers(page)
    for sec in range(seconds, 0, -1):
        print(f"녹화 준비... {sec}초 후 시연을 시작합니다.", flush=True)
        try:
            page.evaluate(
                """(sec) => {
                  let el = document.getElementById('__demo_banner__');
                  if (!el) {
                    el = document.createElement('div');
                    el.id = '__demo_banner__';
                    document.body.appendChild(el);
                  }
                  el.textContent = `녹화 시작 대기 · ${sec}초 후 자동 시연`;
                }""",
                sec,
            )
        except Exception:
            pass
        time.sleep(1)
    try:
        page.evaluate("document.getElementById('__demo_banner__')?.remove()")
    except Exception:
        pass


def smooth_scroll_to(page, selector, block="center"):
    try:
        page.evaluate(
            """({ selector, block }) => {
              const el = document.querySelector(selector);
              if (el) el.scrollIntoView({ behavior: 'smooth', block });
            }""",
            {"selector": selector, "block": block},
        )
        time.sleep(0.55)
    except Exception:
        pass


def move_cursor_to(page, locator):
    try:
        box = locator.bounding_box(timeout=2500)
        if not box:
            return
        x = box["x"] + box["width"] / 2
        y = box["y"] + box["height"] / 2
        page.evaluate(
            """({ x, y }) => {
              const c = document.getElementById('__demo_cursor__');
              if (c) { c.style.left = x + 'px'; c.style.top = y + 'px'; }
            }""",
            {"x": x, "y": y},
        )
        time.sleep(0.4)
    except Exception:
        pass


def highlight(page, selector, duration=1.5, index=0):
    try:
        page.evaluate(
            """({ selector, index }) => {
              document.querySelectorAll('.__demo_hl__').forEach(e => e.classList.remove('__demo_hl__'));
              const nodes = document.querySelectorAll(selector);
              const el = nodes[index];
              if (el) el.classList.add('__demo_hl__');
            }""",
            {"selector": selector, "index": index},
        )
        time.sleep(duration)
    except Exception:
        pass


def clear_highlight(page):
    try:
        page.evaluate(
            "document.querySelectorAll('.__demo_hl__').forEach(e => e.classList.remove('__demo_hl__'))"
        )
    except Exception:
        pass


def safe_click(page, locator, pause=0.8):
    try:
        locator.scroll_into_view_if_needed(timeout=3000)
        time.sleep(0.2)
        move_cursor_to(page, locator)
        page.evaluate(
            """() => {
              const c = document.getElementById('__demo_cursor__');
              if (!c) return;
              c.classList.add('clicking');
              setTimeout(() => c.classList.remove('clicking'), 180);
            }"""
        )
        locator.click(timeout=4000)
        time.sleep(pause)
    except Exception as e:
        print(f"  [skip click] {e}", flush=True)


def safe_fill(page, locator, value, pause=0.45):
    try:
        locator.scroll_into_view_if_needed(timeout=3000)
        time.sleep(0.15)
        move_cursor_to(page, locator)
        locator.click(timeout=3000)
        locator.fill("")
        locator.fill(str(value))
        time.sleep(pause)
    except Exception as e:
        print(f"  [skip fill] {e}", flush=True)


def set_budget_slider(page, start_val, target_val, steps=10, step_delay=0.06):
    """React 제어 range input을 부드럽게 이동시키고 상태를 동기화."""
    try:
        slider = page.locator("input.budget-slider[type='range']").first
        move_cursor_to(page, slider)
        for i in range(1, steps + 1):
            val = round((start_val + (target_val - start_val) * (i / steps)) / 1000) * 1000
            page.evaluate(
                """(val) => {
                  const el = document.querySelector("input.budget-slider[type='range']");
                  if (!el) return;
                  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
                  setter.call(el, String(val));
                  el.dispatchEvent(new Event('input', { bubbles: true }));
                  el.dispatchEvent(new Event('change', { bubbles: true }));
                }""",
                val,
            )
            time.sleep(step_delay)
        slider.fill(str(target_val))
        time.sleep(0.3)
    except Exception as e:
        print(f"  [skip slider] {e}", flush=True)


def page_text(page):
    try:
        return page.locator("body").inner_text(timeout=2500)
    except Exception:
        return ""


def is_quota_blocked(page):
    text = page_text(page)
    return any(marker in text for marker in QUOTA_MARKERS)


def question_page_available(base_url, page=None):
    """한도 화면이 녹화되지 않도록, 이동 전에 응답만 확인한다."""
    try:
        if page is not None:
            text = page.request.get(f"{base_url}{ROUTE_QUESTION}", timeout=45000).text()
        else:
            import urllib.request

            req = urllib.request.Request(
                f"{base_url}{ROUTE_QUESTION}",
                headers={"User-Agent": "bonjeon-demo"},
            )
            with urllib.request.urlopen(req, timeout=45) as response:
                text = response.read().decode("utf-8", errors="replace")
        return not any(marker in text for marker in QUOTA_MARKERS)
    except Exception as e:
        print(f"  [skip q-check] {e}", flush=True)
        return False


def log_step(start_ts, label):
    elapsed = time.time() - start_ts
    print(f"[{elapsed:5.1f}s] {label}", flush=True)


def run_demo(base_url=DEFAULT_BASE_URL, wait_enter=False, countdown_sec=0):
    base_url = base_url.rstrip("/")
    print("질문 페이지 호출 한도를 미리 확인합니다.", flush=True)
    q_available = question_page_available(base_url)
    if not q_available:
        print("  [quota] /q/cafes-best-general 은 녹화하지 않습니다.", flush=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=False,
            args=[
                "--window-size=1320,820",
                "--disable-infobars",
            ],
        )
        context = browser.new_context(
            viewport=VIEWPORT,
            record_video_dir="videos",
            record_video_size=VIEWPORT,
        )
        page = context.new_page()
        video = page.video

        print(f"페이지 로드 중: {base_url}", flush=True)
        loaded = False
        last_error = None
        for wait_until in ("domcontentloaded", "load"):
            try:
                page.goto(base_url, wait_until=wait_until, timeout=30000)
                loaded = True
                break
            except Exception as e:
                last_error = e
                print(f"  [retry load {wait_until}] {e}", flush=True)
        if not loaded:
            raise last_error
        page.wait_for_selector(".hero-block, .ops-block, h1", timeout=15000)
        try:
            leftover = page.evaluate(
                "() => { try { const v = localStorage.getItem('bonjeon-locale'); localStorage.removeItem('bonjeon-locale'); return v; } catch (e) { return null; } }"
            )
            if leftover and leftover != "ko":
                page.reload(wait_until="domcontentloaded", timeout=30000)
                page.wait_for_selector(".hero-block, .ops-block, h1", timeout=15000)
        except Exception:
            pass
        time.sleep(0.7)
        inject_helpers(page)

        if wait_enter:
            input("화면 녹화를 시작한 뒤 [Enter]를 눌러 시연을 시작하세요...")
        else:
            show_countdown(page, countdown_sec)

        t0 = time.time()

        # Scene 1: 메인 진입 (한국어 기본 화면)
        log_step(t0, "Scene 1: 메인 진입 · 한국어 기본 화면")
        page.evaluate("window.scrollTo({ top: 0, behavior: 'smooth' })")
        highlight(page, ".site-header", duration=0.8)
        highlight(page, ".lang-btn", duration=0.8)
        highlight(page, ".edition-line", duration=0.9)
        highlight(page, ".hero-block", duration=1.8)
        clear_highlight(page)
        time.sleep(0.4)

        # Scene 2: 예산 슬라이더 + 정렬 탭 + 나머지 N곳 펼치기/접기
        log_step(t0, "Scene 2: 예산 슬라이더 · 정렬 탭 · 펼치기/접기")
        smooth_scroll_to(page, "section.input-card", block="center")
        highlight(page, ".budget-num", duration=0.6)
        set_budget_slider(page, 10000, 5000, steps=5, step_delay=0.07)
        highlight(page, ".budget-open", duration=1.1)
        set_budget_slider(page, 5000, 10000, steps=5, step_delay=0.06)
        time.sleep(0.4)
        set_budget_slider(page, 10000, 20000, steps=6, step_delay=0.06)
        highlight(page, ".budget-result-head", duration=1.0)

        for label in ("본전 빠른 순", "초기 비용 낮은 순", "폐점률 낮은 순"):
            sort_btn = page.locator(".budget-sort button.segment-item", has_text=label).first
            if sort_btn.count() == 0:
                sort_btn = page.get_by_role("button", name=label).first
            safe_click(page, sort_btn, pause=0.7)
            highlight(page, ".budget-brand-list", duration=0.55)

        more_btn = page.locator("button.budget-more").first
        if more_btn.count() > 0:
            safe_click(page, more_btn, pause=1.1)
            highlight(page, ".budget-brand-list", duration=1.1)
            collapse_btn = page.locator("button.budget-more").first
            safe_click(page, collapse_btn, pause=0.7)
        clear_highlight(page)

        # Scene 2b: 배달 병행·전문 → 본전 기간 변화 → 홀 중심 복귀
        log_step(t0, "Scene 2b: 배달 병행·전문 전환 · 본전 기간 변화 · 홀 중심 복귀")
        delivery_btn = page.get_by_role("button", name="배달 병행·전문").first
        hall_btn = page.get_by_role("button", name="홀 중심").first
        smooth_scroll_to(page, ".ops-block", block="center")
        highlight(page, "section.verdict-card .metric-block", duration=1.0, index=0)
        safe_click(page, delivery_btn, pause=0.8)
        highlight(page, ".delivery-panel", duration=0.8)
        share_70 = page.locator(".delivery-panel .segment-3").nth(0).locator("button.segment-item", has_text="70%").first
        rate_20 = page.locator(".delivery-panel .segment-3").nth(1).locator("button.segment-item", has_text="20%").first
        safe_click(page, share_70, pause=0.55)
        highlight(page, ".delivery-panel .segment-3", duration=0.7, index=0)
        safe_click(page, rate_20, pause=0.55)
        highlight(page, ".delivery-panel .segment-3", duration=0.7, index=1)
        smooth_scroll_to(page, ".segment-4", block="center")
        margin_25 = page.locator(".segment-4 button.segment-item", has_text="25%").first
        safe_click(page, margin_25, pause=0.55)
        highlight(page, ".segment-4", duration=0.9)
        smooth_scroll_to(page, "section.verdict-card .metric-block", block="center")
        highlight(page, "section.verdict-card .metric-block", duration=1.8, index=0)
        try:
            summary = page.locator("details.guide-details > summary").first
            safe_click(page, summary, pause=0.4)
            highlight(page, "details.guide-details .inset-pad", duration=1.3)
            safe_click(page, summary, pause=0.25)
        except Exception:
            pass
        smooth_scroll_to(page, ".ops-block", block="center")
        safe_click(page, hall_btn, pause=0.8)
        highlight(page, "section.verdict-card .metric-block", duration=1.2, index=0)
        clear_highlight(page)

        # Scene 3: 맘스터치 vs 버거킹 비교 + 예산 초과 대안 안내
        log_step(t0, "Scene 3: 후보 브랜드 2곳 비교 및 예산 초과 대안 안내")
        vs_chip = page.locator("button.chip", has_text="맘스터치 vs 버거킹").first
        safe_click(page, vs_chip, pause=1.0)

        smooth_scroll_to(page, "section.verdict-card", block="start")
        highlight(page, "h2.verdict-line", duration=1.3)
        highlight(page, "section.verdict-card .metric-block", duration=1.3, index=0)
        smooth_scroll_to(page, ".budget-gap", block="center")
        highlight(page, "section.verdict-card .metric-block", duration=1.3, index=1)
        highlight(page, ".budget-gap", duration=1.5, index=0)
        highlight(page, "section.verdict-card .metric-block", duration=1.1, index=2)
        clear_highlight(page)

        # Scene 3b: 상권 조건 직접 입력 → 반영 확인 → 초기화
        log_step(t0, "Scene 3b: 상권 조건 직접 입력 · 반영 · 초기화")
        trade_toggle = page.locator("button.trade-toggle").first
        smooth_scroll_to(page, "button.trade-toggle", block="center")
        highlight(page, ".trade-note", duration=0.7)
        safe_click(page, trade_toggle, pause=0.7)

        extra_input = page.get_by_label("보증금 + 권리금 (추가 초기 비용)")
        rent_input = page.get_by_label("월세 · 관리비 (월 고정비)")
        labor_input = page.get_by_label("월 인건비 (월 고정비)")
        safe_fill(page, extra_input, 2000, pause=0.45)
        safe_fill(page, rent_input, 250, pause=0.4)
        safe_fill(page, labor_input, 300, pause=0.5)

        smooth_scroll_to(page, "section.verdict-card", block="start")
        highlight(page, ".trade-applied", duration=1.3)
        highlight(page, "section.verdict-card .metric-block", duration=1.4, index=0)
        smooth_scroll_to(page, "section.verdict-card .metric-block", block="center")
        highlight(page, "section.verdict-card .metric-block", duration=1.2, index=1)
        if page.locator(".budget-gap").count() > 0:
            highlight(page, ".budget-gap", duration=1.3, index=0)

        try:
            summary = page.locator("details.guide-details > summary").first
            safe_click(page, summary, pause=0.45)
            highlight(page, "details.guide-details .inset-pad", duration=1.6)
            safe_click(page, summary, pause=0.3)
        except Exception:
            pass
        clear_highlight(page)

        reset_btn = page.locator("button.trade-reset").first
        smooth_scroll_to(page, "button.trade-reset", block="center")
        safe_click(page, reset_btn, pause=1.0)

        # Scene 4: 계산 근거 펼침 + 본사 상담 질문지 5개 (복사·인쇄)
        log_step(t0, "Scene 4: 계산 근거 및 본사 상담 질문지 5개")
        try:
            summary = page.locator("details.guide-details > summary").first
            safe_click(page, summary, pause=1.2)
            safe_click(page, summary, pause=0.3)
        except Exception:
            pass

        smooth_scroll_to(page, "section.print-pack", block="start")
        highlight(page, "section.print-pack .question-list", duration=1.2)
        try:
            page.evaluate(
                """() => {
                  const item = document.querySelectorAll('section.print-pack .question-list li')[1];
                  if (item) item.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }"""
            )
            time.sleep(0.55)
        except Exception:
            pass
        highlight(page, "section.print-pack .question-list li", duration=1.8, index=1)
        highlight(page, "section.print-pack .stack-actions", duration=1.1)

        copy_btn = page.locator("section.print-pack button", has_text="질문지 복사").first
        safe_click(page, copy_btn, pause=1.1)
        clear_highlight(page)

        # Scene 4b: 헤더 지구본 → English 잠깐 전환 → 한국어 복귀
        log_step(t0, "Scene 4b: 지구본으로 English 전환 후 한국어 복귀")
        page.evaluate("window.scrollTo({ top: 0, behavior: 'smooth' })")
        time.sleep(0.6)
        lang_btn = page.locator("button.lang-btn").first
        safe_click(page, lang_btn, pause=0.7)
        highlight(page, ".lang-menu", duration=1.0)
        english_opt = page.locator("button.lang-option", has_text="English").first
        safe_click(page, english_opt, pause=1.0)
        highlight(page, ".hero-block", duration=1.4)
        highlight(page, ".budget-num", duration=0.9)
        safe_click(page, lang_btn, pause=0.6)
        highlight(page, ".lang-menu", duration=0.7)
        korean_opt = page.locator("button.lang-option", has_text="한국어").first
        safe_click(page, korean_opt, pause=1.0)
        highlight(page, ".hero-block", duration=1.2)
        clear_highlight(page)

        # Scene 5: 개별 URL 대표 페이지 이동
        routes = [
            (ROUTE_CATEGORY, "Scene 5-1: 업종 허브 (/category/places-cafes)", 3.8),
            (ROUTE_BRAND, "Scene 5-2: 브랜드 상세 (/brand/메가커피)", 3.8),
        ]

        for path, label, stay in routes:
            log_step(t0, label)
            try:
                page.goto(f"{base_url}{path}", wait_until="domcontentloaded", timeout=15000)
                time.sleep(0.7)
                inject_helpers(page)
                highlight(page, ".hero-block", duration=1.1)
                page.evaluate("window.scrollTo({ top: 360, behavior: 'smooth' })")
                time.sleep(max(0.9, stay - 2.0))
                clear_highlight(page)
            except Exception as e:
                print(f"  [skip route {path}] {e}", flush=True)

        if q_available and question_page_available(base_url, page):
            log_step(t0, "Scene 5-3: 질문별 대조 (/q/cafes-best-general)")
            try:
                page.goto(f"{base_url}{ROUTE_QUESTION}", wait_until="domcontentloaded", timeout=15000)
                time.sleep(0.7)
                inject_helpers(page)
                if is_quota_blocked(page):
                    print("  [quota] 호출 한도 화면이 확인되어 녹화를 건너뜁니다.", flush=True)
                    page.goto(f"{base_url}{ROUTE_BRAND}", wait_until="domcontentloaded", timeout=15000)
                else:
                    highlight(page, ".hero-block", duration=1.1)
                    page.evaluate("window.scrollTo({ top: 360, behavior: 'smooth' })")
                    time.sleep(1.6)
                    clear_highlight(page)
            except Exception as e:
                print(f"  [skip route {ROUTE_QUESTION}] {e}", flush=True)
        else:
            log_step(t0, "Scene 5-3: 질문별 대조 건너뜀 (호출 한도)")
            print("  [quota] 호출 한도 화면이 예상되어 /q 장면을 녹화하지 않습니다.", flush=True)

        log_step(t0, "시연 완료! 녹화를 종료하세요.")
        time.sleep(1.0)
        context.close()
        if video:
            print(f"영상 저장: {video.path()}", flush=True)
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="창업 본전 Playwright 자동 시연 매크로")
    parser.add_argument("--url", default=DEFAULT_BASE_URL, help="시연할 사이트 주소 (기본: https://bonjeon-pi.vercel.app)")
    parser.add_argument("--enter", action="store_true", help="카운트다운 대신 Enter 키로 시작")
    parser.add_argument("--countdown", type=int, default=0, help="시작 전 대기 초 (기본 0초)")
    args = parser.parse_args()
    try:
        run_demo(base_url=args.url, wait_enter=args.enter, countdown_sec=args.countdown)
    except KeyboardInterrupt:
        print("\n시연을 중단했습니다.", file=sys.stderr)
        sys.exit(0)
