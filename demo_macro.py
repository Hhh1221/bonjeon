"""랭크빌리지 8부스 자동 시연.

  python demo_macro.py                  배포 사이트로 시연
  python demo_macro.py --url http://localhost:3000
  python demo_macro.py --enter          빈 창을 먼저 띄우고, 녹화를 켠 뒤 Enter로 시작
  python demo_macro.py --screenshots    시연 없이 docs/mobile-*.png 7장만 저장
"""

import argparse
import ctypes
import os
import re
import shutil
import subprocess
import sys
import time
from ctypes import wintypes
from pathlib import Path

ROOT = Path(__file__).resolve().parent
_local_browsers = Path(os.environ.get("LOCALAPPDATA", "")) / "ms-playwright"
if _local_browsers.is_dir():
    os.environ["PLAYWRIGHT_BROWSERS_PATH"] = str(_local_browsers)

from playwright.sync_api import Error as PlaywrightError  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

DEPLOY_URL = "https://rank-village.vercel.app"
DOCS_DIR = ROOT / "docs"
VIDEO_DIR = ROOT / "videos"
WIDTH, HEIGHT = 430, 900
WINDOW_LEFT, WINDOW_TOP = 60, 20
WAIT_MS = 6000

# 화면에 보이는 포인터. 마우스가 처음 움직일 때 나타나고, 누르면 물결이 퍼진다.
CURSOR_JS = """
(() => {
  if (window.top !== window || window.__demoCursor) return;
  window.__demoCursor = true;
  const setup = () => {
    const style = document.createElement('style');
    style.textContent = `
      #demo-cursor, .demo-ripple { position: fixed; border-radius: 50%; pointer-events: none; z-index: 2147483647; }
      #demo-cursor {
        width: 22px; height: 22px; margin: -11px 0 0 -11px; opacity: 0;
        background: rgba(184, 74, 57, .55); border: 2px solid #fff;
        box-shadow: 0 1px 6px rgba(0, 0, 0, .35);
        transition: opacity .2s ease, scale .12s ease;
      }
      #demo-cursor.is-down { scale: .72; }
      .demo-ripple {
        width: 24px; height: 24px; margin: -12px 0 0 -12px;
        border: 3px solid rgba(184, 74, 57, .85);
        animation: demo-ripple .6s ease-out forwards;
      }
      @keyframes demo-ripple { to { transform: scale(3); opacity: 0; } }`;
    const cursor = document.createElement('div');
    cursor.id = 'demo-cursor';
    document.documentElement.append(style, cursor);
    const place = (el, e) => { el.style.left = e.clientX + 'px'; el.style.top = e.clientY + 'px'; };
    addEventListener('pointermove', (e) => { place(cursor, e); cursor.style.opacity = 1; }, true);
    addEventListener('pointerdown', (e) => {
      place(cursor, e);
      cursor.classList.add('is-down');
      const ripple = document.createElement('div');
      ripple.className = 'demo-ripple';
      place(ripple, e);
      document.documentElement.append(ripple);
      setTimeout(() => ripple.remove(), 650);
    }, true);
    addEventListener('pointerup', () => cursor.classList.remove('is-down'), true);
  };
  if (document.readyState === 'complete') setup();
  else addEventListener('load', setup, { once: true });
})();
"""

# 요소를 감싼 스크롤 영역(결과 카드 안쪽 또는 페이지)을 부드럽게 옮긴다.
SCROLL_JS = """
(el, { at, ms }) => new Promise((done) => {
  let box = el.parentElement;
  while (box && !(box.scrollHeight > box.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
  if (!box || box === document.body) box = document.scrollingElement;
  const page = box === document.scrollingElement;
  const top = page ? 0 : box.getBoundingClientRect().top;
  const height = page ? innerHeight : box.clientHeight;
  const rect = el.getBoundingClientRect();
  const from = box.scrollTop;
  const goal = from + rect.top - top - Math.max(page ? 90 : 8, height * at - rect.height / 2);
  const to = Math.max(0, Math.min(box.scrollHeight - height, goal));
  if (Math.abs(to - from) < 6) return done();
  const start = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - start) / ms);
    box.scrollTo({ top: from + (to - from) * (p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2), behavior: 'instant' });
    p < 1 ? requestAnimationFrame(step) : done();
  };
  requestAnimationFrame(step);
})
"""


class Demo:
    def __init__(self, page, base_url):
        self.page = page
        self.base = base_url
        self.x, self.y = WIDTH / 2, HEIGHT * 0.6
        self.t0 = time.time()

    # ---- 기본 동작 -------------------------------------------------------
    def log(self, text):
        print(f"[{time.time() - self.t0:5.1f}s] {text}", flush=True)

    def hold(self, seconds):
        self.page.wait_for_timeout(int(seconds * 1000))

    def seen(self, target, timeout=WAIT_MS):
        """보이면 True. 늦거나 없으면 False만 돌려주고 시연은 계속한다."""
        try:
            target.first.wait_for(state="visible", timeout=timeout)
            return True
        except PlaywrightError:
            if self.page.is_closed():
                raise
            return False

    def glide(self, x, y, seconds=0.38):
        """일정한 시간 동안 천천히 출발해 천천히 멈춘다."""
        x0, y0, start = self.x, self.y, time.time()
        while True:
            p = min(1.0, (time.time() - start) / seconds)
            e = p * p * (3 - 2 * p)
            self.page.mouse.move(x0 + (x - x0) * e, y0 + (y - y0) * e)
            if p >= 1:
                break
            self.page.wait_for_timeout(12)
        self.x, self.y = x, y

    def scroll_to(self, target, at=0.5, ms=650):
        try:
            target.first.evaluate(SCROLL_JS, {"at": at, "ms": ms}, timeout=WAIT_MS)
        except PlaywrightError:
            if self.page.is_closed():
                raise

    def point(self, target, timeout=WAIT_MS):
        if not self.seen(target, timeout):
            return False
        box = target.first.bounding_box()
        view = self.page.evaluate("innerHeight")
        if box and (box["y"] < 84 or box["y"] + box["height"] > view - 24):
            self.scroll_to(target)
            box = target.first.bounding_box()
        if not box:
            return False
        self.glide(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        self.hold(0.12)
        return True

    def press(self, seconds=0.09):
        self.page.mouse.down()
        self.hold(seconds)
        self.page.mouse.up()

    def click(self, target, label, timeout=WAIT_MS, after=0.3):
        if not self.point(target, timeout):
            self.log(f"건너뜀: {label}")
            return False
        self.press()
        self.hold(after)
        return True

    def button(self, name):
        return self.page.get_by_role("button", name=name)

    def go_booth(self, name, path, ready):
        """메뉴를 열어 부스로 옮긴다. 열리지 않으면 주소로 바로 간다."""
        menu = self.button(re.compile("^메뉴$"))
        if self.seen(menu, 800):
            self.click(menu, "메뉴", after=0.35)
        group = self.page.get_by_text(re.compile("체험 · 게임|체험·게임"))
        if self.seen(group, 400):
            self.click(group.first, "체험 · 게임", timeout=800, after=0.2)
        self.click(self.page.get_by_role("navigation").get_by_role("link", name=re.compile(name)), f"{name} 메뉴", after=0.2)
        self.ensure_booth(path, ready)

    def ensure_booth(self, path, ready):
        if not self.seen(ready, 8000):
            self.log(f"{path} 주소로 바로 이동")
            self.page.goto(self.base + path, wait_until="domcontentloaded", timeout=30000)
            self.seen(ready, 8000)

    def nudge(self, arrow, seconds):
        if self.point(self.button(arrow), 2000):
            self.press(seconds)
            self.hold(0.12)

    def drop_prize(self, card, arrow, seconds):
        """집게를 짧게 옮긴 뒤 내린다. 놓치면 한 번만 다시 시도한다."""
        for attempt in (1, 2):
            self.log(f"집게 내리기 {attempt}회")
            self.nudge(arrow if attempt == 1 else ("집게 왼쪽" if arrow == "집게 오른쪽" else "집게 오른쪽"), seconds)
            self.click(self.button("집게 내리기"), "집게 내리기", after=0.1)
            if self.seen(card, 5200):
                return True
        return False

    # ---- 시연 순서 -------------------------------------------------------
    def intro(self):
        self.page.goto(f"{self.base}/", wait_until="domcontentloaded", timeout=45000)
        self.t0 = time.time()
        self.log("인트로")
        overlay = self.page.locator(".intro-overlay")
        if self.seen(self.page.locator(".intro-overlay.is-on, .intro-overlay.is-leaving"), 4000):
            try:
                overlay.wait_for(state="detached", timeout=10000)
            except PlaywrightError:
                self.click(self.button("건너뛰기"), "건너뛰기", timeout=500)
        else:
            self.log("인트로가 재생되지 않아 메인화면으로 진행")
        self.seen(self.page.get_by_role("heading", name="AI가 미는 우리 동네 가게"), 8000)
        self.hold(0.3)

    def local(self):
        self.log("AI가 미는 우리 동네 가게")
        discovery = self.page.locator(".discovery-line")
        shops = self.page.locator(".local-shops")
        self.seen(discovery, 8000)
        self.seen(shops, 4000)
        if self.seen(discovery, 1500):
            self.scroll_to(discovery, at=0.32, ms=500)
        self.hold(1.8)

        self.log("부산 서면으로 바꾸기")
        self.click(self.button("부산 서면"), "부산 서면", after=0.25)
        self.seen(self.page.get_by_text(re.compile("부산|서면")), 5000)
        self.seen(shops, 5000)
        if self.seen(discovery, 2000):
            self.scroll_to(discovery, at=0.32, ms=450)
        self.hold(1.8)

        self.log("내 동네 핀 저장")
        self.click(self.button("내 동네 핀 저장"), "내 동네 핀 저장", after=0.3)
        cites = self.page.get_by_role("heading", name="AI 답변에 인용된 동네 출처 글")
        copy = self.button(re.compile("답사·계약 전 확인표 복사|확인표를 복사"))
        if self.seen(cites, 4000):
            self.scroll_to(cites, at=0.28, ms=700)
        if self.seen(copy, 3000):
            self.scroll_to(copy, at=0.7, ms=600)
        self.click(copy, "확인표 복사", after=0.25)
        self.hold(1.8)

    def claw(self):
        self.log("순위뽑기")
        drop = self.button("집게 내리기")
        self.go_booth("순위뽑기", "/claw", drop)
        card = self.page.get_by_role("dialog").filter(has_text="내 기록에 자동 저장됨")
        if not self.drop_prize(card, "집게 오른쪽", 0.28):
            self.log("이번에는 놓쳐서 다음 부스로 진행")
            return
        self.log("결과 카드")
        self.hold(2.0)
        close = card.get_by_role("button", name="닫기")
        if not self.click(close, "결과 닫기", timeout=2000):
            self.page.keyboard.press("Escape")
            self.hold(0.25)

    def versus(self):
        self.log("순위 대결")
        choices = self.button(re.compile("이 (브랜드|출처) 고르기"))
        self.go_booth("순위 대결", "/vs", choices)
        if not self.seen(choices, 8000):
            self.log("첫 문제가 열리지 않아 다음 부스로 진행")
            return

        self.log("1번째 문제")
        self.click(choices.first, "보기", after=0.2)
        self.seen(self.page.get_by_text(re.compile("^(정답|오답|기록 확인) · ")), 3000)
        self.hold(1.2)
        self.click(self.button("다음 대결"), "다음 대결", after=0.2)

        self.log("2번째 문제 · 출처")
        source_q = self.page.get_by_text(re.compile("가장 많이 참고한 출처"))
        self.seen(source_q, 8000)
        if not self.seen(choices, 4000):
            self.log("출처 문제가 열리지 않아 다음 부스로 진행")
            return
        self.click(choices.first, "출처 보기", after=0.2)
        fact = self.page.get_by_text(re.compile("^(정답|오답|기록 확인) · "))
        if self.seen(fact, 3000):
            self.scroll_to(fact, at=0.45, ms=400)
        self.hold(1.8)

    def roulette(self):
        self.log("내 예산 룰렛")
        spin = self.button(re.compile("룰렛 돌리기|다시 돌리기"))
        self.go_booth("내 예산 룰렛", "/roulette", spin)
        self.click(self.button("1억 원"), "예산 1억 원", after=0.2)
        self.click(spin, "룰렛 돌리기", after=0.15)
        receipt = self.page.get_by_text("창업 영수증", exact=True)
        self.seen(receipt, 4000)
        if self.seen(self.page.get_by_text("룰렛이 멈추는 중"), 400):
            self.seen(receipt, 3000)
        if self.seen(receipt, 1500):
            self.scroll_to(receipt, at=0.4, ms=450)
        self.hold(2.0)

    def updown(self):
        self.log("창업비 업다운")
        pick = self.button(re.compile("더 비싸다|더 싸다"))
        self.go_booth("창업비 업다운", "/updown", pick)
        self.click(self.button("더 비싸다"), "더 비싸다", after=0.2)
        if self.seen(self.page.get_by_text(re.compile("^(정답|오답)$")), 3000):
            self.scroll_to(self.page.get_by_text(re.compile("공정위")), at=0.5, ms=400)
        self.hold(1.8)

    def gap(self):
        self.log("AI 1위, 실제로는?")
        ready = self.page.get_by_role("heading", name=re.compile("업종별 대비|AI 1위, 실제로는\\?"))
        self.go_booth("AI 1위, 실제로는?", "/gap", ready)
        cards = self.page.get_by_text(re.compile("폐점·명의변경이 많은 곳|숨은 알짜|업종별 대비"))
        if self.seen(cards, 8000):
            self.scroll_to(cards.first, at=0.35, ms=800)
        twist = self.page.get_by_role("heading", name="업종 내 반전")
        if self.seen(twist, 2500):
            self.scroll_to(twist, at=0.28, ms=900)
        self.hold(2.0)

    def rumor(self):
        self.log("AI 소문방")
        ready = self.page.get_by_role("heading", name=re.compile("AI가 믿은 소문 출처|AI가 진짜 믿은 소문 출처|투명인간"))
        self.go_booth("AI 소문방", "/rumor", ready)
        bars = self.page.locator(".rumor-bars")
        if self.seen(bars, 8000):
            self.scroll_to(bars, at=0.4, ms=550)
        check = self.page.locator(".rumor-check").first
        if self.seen(check, 3000):
            self.scroll_to(check, at=0.55, ms=500)
            self.click(check, "투명인간 체크", after=0.2)
        copy = self.button(re.compile("체크리스트.*복사|체크리스트를 복사"))
        self.click(copy, "체크리스트 복사", after=0.2)
        self.hold(1.8)

    def bonjeon(self):
        self.log("창업 본전")
        lead = self.page.get_by_text(re.compile("폐점·양도양수를 바로 비교합니다"))
        self.go_booth("창업 본전", "/bonjeon", lead)
        discovery = self.page.locator(".discovery-line")
        if self.seen(discovery, 4000):
            self.scroll_to(discovery, at=0.28, ms=550)

        slider = self.page.get_by_role("slider")
        if self.seen(slider):
            self.scroll_to(slider, at=0.6, ms=650)
            self.hold(0.12)
            self.drag_budget(slider.first, 0.14)
            self.hold(0.3)

        self.click(self.button(re.compile("질문지 복사|질문.*복사")), "질문지 복사", after=0.3)

        source = self.page.get_by_role("link", name="출처: GenRank.com").last
        if self.seen(source):
            self.scroll_to(source, at=0.9, ms=550)
            self.point(source, 1000)
        self.hold(2.5)

    def drag_budget(self, slider, ratio):
        box = slider.bounding_box()
        if not box:
            return
        low, high, now = slider.evaluate("(el) => [Number(el.min), Number(el.max), Number(el.value)]")
        thumb = 18

        def at(part):
            return box["x"] + thumb / 2 + part * (box["width"] - thumb)

        y = box["y"] + box["height"] / 2
        self.glide(at((now - low) / (high - low)), y)
        self.page.mouse.down()
        self.hold(0.12)
        self.glide(at(ratio), y, seconds=0.85)
        self.page.mouse.up()
        if slider.evaluate("(el) => Number(el.value)") == now:
            slider.fill(str(int(round((low + ratio * (high - low)) / 1e7) * 1e7)))

    def run(self):
        for step in (self.intro, self.local, self.claw, self.versus, self.roulette, self.updown, self.gap, self.rumor, self.bonjeon):
            try:
                step()
            except PlaywrightError as error:
                if self.page.is_closed():
                    raise
                self.log(f"{step.__name__} 단계를 마치지 못해 다음으로 진행: {str(error).splitlines()[0]}")
        self.log("시연 완료")


# ---- 브라우저 ------------------------------------------------------------
def launch(p, headless):
    """인트로 영상(H.264)과 효과음이 나오도록 설치된 Chrome, Edge를 먼저 쓴다."""
    for channel in ("chrome", "msedge", None):
        try:
            return p.chromium.launch(channel=channel, headless=headless, args=["--disable-infobars"])
        except PlaywrightError as error:
            last = error
    raise last


def work_height():
    """작업 표시줄을 뺀 화면 높이. 알 수 없으면 넉넉한 값."""
    try:
        rect = wintypes.RECT()
        ctypes.windll.user32.SystemParametersInfoW(48, 0, ctypes.byref(rect), 0)
        return rect.bottom - rect.top
    except (AttributeError, OSError):
        return 1040


def open_window(context):
    """Chrome 일반 창은 430px까지 줄지 않아, 폭이 딱 맞는 팝업 창으로 연다."""
    opener = context.new_page()
    with context.expect_page() as opened:
        opener.evaluate(f"window.open('about:blank', '_blank', 'popup=1,width={WIDTH},height={HEIGHT}')")
    page = opened.value
    opener.close()
    cdp = context.new_cdp_session(page)
    window = cdp.send("Browser.getWindowForTarget")
    bounds = window["bounds"]
    inner_w, inner_h = page.evaluate("[innerWidth, innerHeight]")
    height = min(bounds["height"] + HEIGHT - inner_h, work_height() - WINDOW_TOP)
    cdp.send(
        "Browser.setWindowBounds",
        {
            "windowId": window["windowId"],
            "bounds": {"left": WINDOW_LEFT, "top": WINDOW_TOP, "width": bounds["width"] + WIDTH - inner_w, "height": height},
        },
    )
    page.bring_to_front()
    return page


def save_video(page):
    """--record: 화면만 저장한다. 소리는 OBS 같은 화면 녹화로 담아야 한다."""
    raw = Path(page.video.path())
    webm, mp4 = VIDEO_DIR / "rankvillage-demo.webm", VIDEO_DIR / "rankvillage-demo.mp4"
    raw.replace(webm)
    print(f"영상 저장: {webm}", flush=True)
    ffmpeg = shutil.which("ffmpeg")
    if ffmpeg:
        command = [ffmpeg, "-y", "-i", str(webm), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(mp4)]
        if subprocess.run(command, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0:
            print(f"영상 저장: {mp4}", flush=True)


def run_demo(args):
    with sync_playwright() as p:
        browser = launch(p, headless=False)
        options = {"no_viewport": True, "locale": "ko-KR", "reduced_motion": "no-preference"}
        if args.record:
            VIDEO_DIR.mkdir(exist_ok=True)
            options.update(record_video_dir=str(VIDEO_DIR), record_video_size={"width": WIDTH, "height": HEIGHT})
        # 새 컨텍스트는 시크릿 창과 같아 저장 기록이 없고, 인트로가 매번 재생된다.
        context = browser.new_context(**options)
        context.grant_permissions(["clipboard-read", "clipboard-write"], origin=args.url)
        context.add_init_script(CURSOR_JS)
        page = open_window(context)
        try:
            if args.enter:
                input("녹화를 켠 뒤 [Enter]를 누르면 시연을 시작합니다...")
                page.bring_to_front()
            elif args.countdown:
                print(f"{args.countdown}초 뒤 시연을 시작합니다.", flush=True)
                page.wait_for_timeout(args.countdown * 1000)
            Demo(page, args.url).run()
            if args.wait_end:
                input("[Enter]를 누르면 창을 닫습니다...")
            else:
                page.wait_for_timeout(3000)
        finally:
            context.close()
            if args.record:
                save_video(page)
            browser.close()


def save_screenshots(args):
    """docs용 390x844 화면. 포인터와 인트로 없이 찍는다."""
    DOCS_DIR.mkdir(exist_ok=True)
    with sync_playwright() as p:
        browser = launch(p, headless=True)
        context = browser.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR")
        context.add_init_script("localStorage.setItem('rankvillage:intro-seen:v1', '1')")
        page = context.new_page()

        def shot(path, ready, filename, click=False):
            page.goto(args.url + path, wait_until="load", timeout=45000)
            try:
                ready().first.wait_for(state="visible", timeout=8000)
                page.wait_for_timeout(1500)
                if click:
                    ready().first.click(timeout=WAIT_MS)
                    page.wait_for_timeout(600)
            except PlaywrightError:
                print(f"{path} 화면이 준비되지 않아 건너뜁니다.", flush=True)
                return
            page.evaluate("document.fonts.ready.then(() => true)")
            page.screenshot(path=str(DOCS_DIR / filename))
            print(f"화면 저장: {DOCS_DIR / filename}", flush=True)

        shot("/", lambda: page.get_by_role("heading", name="AI가 미는 우리 동네 가게"), "mobile-local.png")
        shot("/claw", lambda: page.get_by_role("button", name="집게 내리기"), "mobile-claw.png")
        shot("/vs", lambda: page.get_by_role("button", name=re.compile("이 (브랜드|출처) 고르기")), "mobile-vs.png", click=True)
        shot("/roulette", lambda: page.get_by_text("창업 영수증", exact=True), "mobile-roulette.png")
        shot("/gap", lambda: page.get_by_role("heading", name="업종별 대비"), "mobile-gap.png")
        shot("/rumor", lambda: page.locator(".rumor-bars"), "mobile-rumor.png")
        shot("/bonjeon", lambda: page.get_by_text(re.compile("폐점·양도양수를 바로 비교합니다")), "mobile-bonjeon.png")
        browser.close()


def main():
    parser = argparse.ArgumentParser(description="랭크빌리지 8부스 자동 시연")
    parser.add_argument("--url", default=DEPLOY_URL, help=f"시연할 주소 (기본 {DEPLOY_URL})")
    parser.add_argument("--enter", action="store_true", help="빈 창을 띄우고 Enter를 누르면 시작")
    parser.add_argument("--countdown", type=int, default=0, help="창을 띄운 뒤 시작 전 대기 초")
    parser.add_argument("--wait-end", action="store_true", help="끝난 뒤 3초 대신 Enter를 기다려 닫기")
    parser.add_argument("--record", action="store_true", help="videos/에 소리 없는 영상 저장")
    parser.add_argument("--screenshots", action="store_true", help="시연 없이 docs/mobile-*.png 7장 저장")
    args = parser.parse_args()
    args.url = args.url.rstrip("/")
    try:
        save_screenshots(args) if args.screenshots else run_demo(args)
    except KeyboardInterrupt:
        print("\n시연을 중단했습니다.", file=sys.stderr)
    except PlaywrightError as error:
        print(f"시연을 마치지 못했습니다: {str(error).splitlines()[0]}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
