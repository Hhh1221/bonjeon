import argparse
import os
import shutil
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
VIDEO_DIR = ROOT / "videos"
WEBM_PATH = VIDEO_DIR / "rankvillage-demo.webm"
MP4_PATH = VIDEO_DIR / "rankvillage-demo.mp4"
LOCAL_URL = "http://localhost:3000"
DEPLOY_URL = "https://rank-village.vercel.app"
VIEWPORT = {"width": 390, "height": 844}

_local_browsers = Path(os.environ.get("LOCALAPPDATA", "")) / "ms-playwright"
if _local_browsers.is_dir():
    os.environ["PLAYWRIGHT_BROWSERS_PATH"] = str(_local_browsers)

CURSOR_JS = """
(() => {
  if (window.__demoCursorReady) {
    const existing = document.getElementById('demo-cursor');
    if (existing) return;
  }
  window.__demoCursorReady = true;
  const style = document.createElement('style');
  style.textContent = `
    #demo-cursor {
      position: fixed;
      left: 40px;
      top: 120px;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      border: 2px solid rgba(31, 77, 62, 0.85);
      background: rgba(31, 77, 62, 0.32);
      box-shadow: 0 0 0 4px rgba(31, 77, 62, 0.12);
      pointer-events: none;
      z-index: 999999;
      transform: translate(-50%, -50%);
      transition: left 0.18s ease, top 0.18s ease, transform 0.12s ease, background 0.12s ease;
    }
    #demo-cursor.is-down {
      transform: translate(-50%, -50%) scale(0.78);
      background: rgba(31, 77, 62, 0.55);
    }
  `;
  document.head.appendChild(style);
  const cursor = document.createElement('div');
  cursor.id = 'demo-cursor';
  document.body.appendChild(cursor);
  const place = (event) => {
    cursor.style.left = event.clientX + 'px';
    cursor.style.top = event.clientY + 'px';
  };
  window.addEventListener('pointermove', place, true);
  window.addEventListener('pointerdown', (event) => {
    place(event);
    cursor.classList.add('is-down');
  }, true);
  window.addEventListener('pointerup', () => cursor.classList.remove('is-down'), true);
})();
"""


def default_base_url():
    try:
        with urllib.request.urlopen(LOCAL_URL, timeout=3) as response:
            if response.status == 200:
                return LOCAL_URL
    except Exception:
        pass
    return DEPLOY_URL


def log_step(start_ts, label):
    print(f"[{time.time() - start_ts:5.1f}s] {label}", flush=True)


def hold_until(start_ts, mark):
    remain = mark - (time.time() - start_ts)
    if remain > 0:
        time.sleep(remain)


def hide_dev_badge(page):
    try:
        page.add_style_tag(
            content="nextjs-portal,[data-next-badge-root],#__next-build-watcher{display:none!important;}"
        )
    except Exception:
        pass


def show_cursor(page):
    try:
        page.evaluate(CURSOR_JS)
    except Exception:
        pass


def move_cursor(page, x, y):
    page.mouse.move(x, y, steps=22)
    time.sleep(0.2)


def point_at(page, locator):
    locator.scroll_into_view_if_needed(timeout=5000)
    time.sleep(0.25)
    box = locator.bounding_box(timeout=5000)
    if not box:
        return None
    x = box["x"] + box["width"] / 2
    y = box["y"] + box["height"] / 2
    move_cursor(page, x, y)
    time.sleep(0.28)
    return x, y


def smooth_click(page, locator, pause=0.7):
    point = point_at(page, locator)
    if not point:
        locator.click(timeout=5000)
    else:
        page.mouse.down()
        time.sleep(0.08)
        page.mouse.up()
    time.sleep(pause)


def smooth_scroll(page, selector, block="center"):
    page.evaluate(
        """({ selector, block }) => {
          const el = document.querySelector(selector);
          if (el) el.scrollIntoView({ behavior: 'smooth', block });
        }""",
        {"selector": selector, "block": block},
    )
    time.sleep(1.05)


def hold_arrow(page, index, seconds):
    button = page.locator(".controls button.ctrl-move").nth(index)
    point = point_at(page, button)
    if not point:
        return
    page.mouse.down()
    time.sleep(seconds)
    page.mouse.up()
    time.sleep(0.35)


def wait_drop_settled(page, timeout=12):
    deadline = time.time() + timeout
    while time.time() < deadline:
        if page.locator(".prize-card").count():
            return "caught"
        time.sleep(0.25)
    return "settled"


def draw_until_prize(page, start_ts, deadline):
    attempt = 0
    while time.time() < deadline and attempt < 6:
        if page.locator(".prize-card").count():
            return True
        attempt += 1
        log_step(start_ts, f"집게 내리기 {attempt}회")
        hold_arrow(page, 1 if attempt % 2 else 0, 0.45)
        smooth_click(page, page.locator(".ctrl.drop"), pause=0.3)
        if wait_drop_settled(page, timeout=11) == "caught":
            return True
        time.sleep(0.5)
    return page.locator(".prize-card").count() > 0


def wait_prize_details(page):
    try:
        page.wait_for_function(
            """() => {
              const card = document.querySelector('.prize-card');
              if (!card) return false;
              const text = card.innerText || '';
              return text.includes('출처: GenRank.com')
                && text.includes('↗')
                && !text.includes('불러오는 중');
            }""",
            timeout=20000,
        )
    except Exception:
        pass


def scroll_prize(page, top):
    page.evaluate(
        """(top) => {
          const card = document.querySelector('.prize-card');
          if (card) card.scrollTo({ top, behavior: 'smooth' });
        }""",
        top,
    )
    time.sleep(1.1)


def choose_brand(page, index, name):
    select = page.locator(".bonjeon-picks select").nth(index)
    point_at(page, select)
    try:
        select.select_option(label=name)
    except Exception:
        pass
    time.sleep(0.45)


def find_ffmpeg():
    found = shutil.which("ffmpeg")
    if found:
        return found
    extras = [
        Path(os.environ.get("LOCALAPPDATA", "")) / "Microsoft" / "WinGet" / "Links" / "ffmpeg.exe",
        Path("C:/ffmpeg/bin/ffmpeg.exe"),
        Path("C:/Program Files/ffmpeg/bin/ffmpeg.exe"),
    ]
    for path in extras:
        if path.is_file():
            return str(path)
    return None


def convert_mp4(ffmpeg):
    if not ffmpeg or not WEBM_PATH.is_file():
        print("ffmpeg가 없어 mp4 변환은 건너뜁니다.", flush=True)
        return
    cmd = [
        ffmpeg,
        "-y",
        "-i",
        str(WEBM_PATH),
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        str(MP4_PATH),
    ]
    subprocess.run(cmd, check=False, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if MP4_PATH.is_file():
        print(f"영상 저장: {MP4_PATH}", flush=True)


def run_demo(base_url, wait_enter=False, countdown_sec=0):
    base_url = base_url.rstrip("/")
    VIDEO_DIR.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=False,
            args=["--disable-infobars", "--window-size=430,920", "--window-position=48,32"],
        )
        context = browser.new_context(
            viewport=VIEWPORT,
            device_scale_factor=1,
            record_video_dir=str(VIDEO_DIR),
            record_video_size=VIEWPORT,
            locale="ko-KR",
        )
        context.add_init_script(
            """
            localStorage.setItem('bonjeon-locale', 'ko');
            localStorage.setItem('ai-claw.muted', '0');
            """
        )
        page = context.new_page()
        video = page.video

        try:
            print(f"브라우저 창을 띄웁니다: {base_url}/", flush=True)
            page.goto(f"{base_url}/", wait_until="domcontentloaded", timeout=45000)
            page.wait_for_selector("canvas", timeout=30000)
            hide_dev_badge(page)
            show_cursor(page)
            page.bring_to_front()
            page.wait_for_timeout(800)

            if wait_enter:
                input("브라우저 창이 떠 있습니다. OBS 녹화를 켠 뒤 [Enter]를 눌러 시연을 시작하세요...")
            elif countdown_sec:
                print(f"브라우저 창이 떠 있습니다. OBS 녹화를 켜 주세요. {countdown_sec}초 뒤 시연을 시작합니다.", flush=True)
                for sec in range(countdown_sec, 0, -1):
                    print(f"녹화 준비... {sec}초 후 시연을 시작합니다.", flush=True)
                    time.sleep(1)
            else:
                print("브라우저 창이 떠 있습니다. 시연을 시작합니다.", flush=True)

            t0 = time.time()

            log_step(t0, "1. 순위뽑기 진입 · 기기와 출처 정지")
            page.evaluate("window.scrollTo({ top: 0, behavior: 'smooth' })")
            move_cursor(page, 196, 250)
            hold_until(t0, 6.0)

            log_step(t0, "2. 방향키 이동 · 집게 내리기 · 미끄러짐 대기")
            hold_arrow(page, 1, 1.35)
            hold_arrow(page, 0, 0.55)
            smooth_click(page, page.locator(".ctrl.drop"), pause=0.2)
            outcome = wait_drop_settled(page, timeout=12)
            time.sleep(1.6)
            if outcome != "caught" and time.time() - t0 < 14.5:
                smooth_click(page, page.locator(".ctrl.drop"), pause=0.2)
                wait_drop_settled(page, timeout=8)
                time.sleep(0.8)
            if page.locator(".prize-card").count():
                time.sleep(1.2)
                close_btn = page.locator(".prize-card .modal-x").first
                if close_btn.count():
                    smooth_click(page, close_btn, pause=0.4)
            hold_until(t0, 20.0)

            log_step(t0, "3. 카테고리 변경 · 기계 톡 치기 · 캡슐 뽑기")
            before = page.locator(".cat-display span").inner_text()
            smooth_click(page, page.locator(".mini-key", has_text="랜덤"), pause=0.4)
            try:
                page.wait_for_function(
                    """(prev) => {
                      const label = document.querySelector('.cat-display span');
                      return Boolean(document.querySelector('canvas')) && label && label.textContent !== prev;
                    }""",
                    arg=before,
                    timeout=20000,
                )
            except Exception:
                page.wait_for_selector("canvas", timeout=15000)
            hide_dev_badge(page)
            show_cursor(page)
            time.sleep(1.2)
            smooth_click(page, page.locator(".ctrl.nudge"), pause=1.1)
            caught = draw_until_prize(page, t0, min(time.time() + 12, t0 + 34))
            if not caught:
                raise RuntimeError("결과 카드가 열리지 않았습니다.")
            hold_until(t0, 30.0)

            log_step(t0, "4. 결과 카드 · AI 보기 · 출처")
            wait_prize_details(page)
            scroll_prize(page, 0)
            time.sleep(1.0)
            summary = page.locator(".prize-card .ai-names summary").first
            if summary.count():
                smooth_click(page, summary, pause=1.2)
            scroll_prize(page, 180)
            time.sleep(1.1)
            scroll_prize(page, 420)
            time.sleep(1.2)
            page.evaluate(
                """() => {
                  const card = document.querySelector('.prize-card');
                  const source = card && [...card.querySelectorAll('p')].find((el) => (el.textContent || '').includes('출처: GenRank.com'));
                  if (source) source.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }"""
            )
            time.sleep(2.2)
            hold_until(t0, 44.0)

            log_step(t0, "5. 내 도감 확인")
            close_btn = page.locator(".prize-card .modal-x").first
            if close_btn.count():
                smooth_click(page, close_btn, pause=0.45)
            smooth_click(page, page.locator(".ctrl-sub", has_text="내 도감"), pause=0.4)
            page.wait_for_selector(".guide-card", timeout=8000)
            time.sleep(2.4)
            dex_close = page.locator(".guide-card .modal-x").first
            if dex_close.count():
                smooth_click(page, dex_close, pause=0.4)
            hold_until(t0, 50.0)

            log_step(t0, "6. 창업 본전 · 폐점과 양도양수 · 관심과 유지력")
            page.evaluate("window.scrollTo({ top: 0, behavior: 'smooth' })")
            time.sleep(0.5)
            smooth_click(page, page.locator('.booth-switch a[href="/bonjeon"]'), pause=0.3)
            page.wait_for_selector(".bonjeon-alert", timeout=30000)
            hide_dev_badge(page)
            show_cursor(page)
            choose_brand(page, 0, "컴포즈커피")
            choose_brand(page, 1, "메가커피")
            smooth_scroll(page, ".bonjeon-alert", "start")
            time.sleep(2.4)
            smooth_scroll(page, ".bonjeon-compare", "start")
            time.sleep(2.0)
            arrows = page.locator(".bonjeon-compare .gr-out")
            if arrows.count():
                point_at(page, arrows.first)
                time.sleep(1.1)
            hold_until(t0, 66.0)

            log_step(t0, "7. 마진 버튼 · 본전 개월 · 인용 출처")
            smooth_scroll(page, ".bonjeon-controls", "center")
            for label in ("10%", "15%", "20%"):
                smooth_click(page, page.locator(".margin-btn", has_text=label).first, pause=1.15)
            time.sleep(0.5)
            smooth_scroll(page, ".bonjeon-sources", "start")
            time.sleep(1.8)
            hold_until(t0, 76.0)

            log_step(t0, "8. 안내 · 문의 · 마무리 정지")
            page.evaluate("window.scrollTo({ top: 0, behavior: 'smooth' })")
            time.sleep(0.7)
            smooth_click(page, page.locator(".guide-btn"), pause=0.4)
            page.wait_for_selector(".guide-modal", timeout=8000)
            time.sleep(2.2)
            hold_until(t0, 80.0)
            elapsed = time.time() - t0
            if elapsed < 76:
                time.sleep(76 - elapsed)
            log_step(t0, f"시연 완료 ({time.time() - t0:.1f}s)")
        finally:
            context.close()
            browser.close()

        raw_path = Path(video.path()) if video else None
        if raw_path and raw_path.is_file():
            if WEBM_PATH.exists() and WEBM_PATH != raw_path:
                WEBM_PATH.unlink()
            raw_path.replace(WEBM_PATH)
            print(f"영상 저장: {WEBM_PATH}", flush=True)
        else:
            print("녹화 파일을 찾지 못했습니다.", flush=True)

    convert_mp4(find_ffmpeg())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="랭크빌리지 순위뽑기·창업 본전 풀 데모 녹화")
    parser.add_argument("--url", default=default_base_url(), help="시연할 사이트 주소 (로컬이 켜져 있으면 localhost:3000)")
    parser.add_argument("--enter", action="store_true", help="카운트다운 대신 Enter 키로 시작")
    parser.add_argument("--countdown", type=int, default=0, help="창을 띄운 뒤 시연 시작 전 대기 초 (기본 0초)")
    args = parser.parse_args()
    try:
        run_demo(base_url=args.url, wait_enter=args.enter, countdown_sec=args.countdown)
    except KeyboardInterrupt:
        print("\n시연을 중단했습니다.", file=sys.stderr)
        sys.exit(0)
