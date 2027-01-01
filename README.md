# 랭크빌리지

랭크빌리지(RankVillage)는 GenRank.com의 주간 AI 언급 기록과 공공 실측 데이터를 다섯 개의 플레이어블 탭에서 직접 확인하고 대조하는 웹 서비스입니다.

측정 주차: **2026년 12월 27일 에디션** · 출처: GenRank.com

## 5탭 플레이어블 구조

상단·사이드 내비게이션은 아래 다섯 탭으로 고정합니다.

1. **`/` AI 지오게서** — GenRank 84개 지역 질문 기록, 기상청 실시간 날씨, 국토부 아파트 실거래가, 한국관광공사 명소 사진을 단서로 숨겨진 동네를 지도에 찍습니다. 다섯 라운드입니다.
   - 사용자와 문제: KST 날짜를 시드로 매일 자정에 `오늘의 5동네`가 새로 출제되고, 상태 줄에 `오늘의 도전 (M/D)`와 최고 기록이 보입니다. 다섯 라운드가 끝나면 `새 랜덤 5동네 연습`으로 이어서 플레이할 수 있습니다.
   - 핵심 기능: 정답 영수증의 가게마다 `[지도 열기]`로 네이버 지도 검색을 열고, `[이 동네 부루마블로 이동]`과 `[오늘 결과 복사]`로 결과를 본 뒤 바로 다음 행동으로 이어집니다.
2. **`/marble` AI 부루마블** — 16칸 대한민국 동네 보드에서 주사위를 굴립니다. 도착한 칸마다 국토부 실거래가, 공정위 창업비, GenRank 언급률을 보고 동네 브랜드를 인수하거나 패스합니다. 출발 자금은 3억 원입니다.
3. **`/auction` 블라인드 창업 경매장** — 브랜드 이름을 가린 채 AI 순위와 출처 비중만 보고 입찰합니다. 망치를 누르면 공정위 창업비·폐점·양도양수가 열리고 입찰가 대비 손익이 정산됩니다. 다섯 라운드, 시드머니 2억 원입니다.
4. **`/claw` 순위뽑기** — 모드 1 `오늘 어디 가지?`는 기상청 실시간 날씨와 관광공사 사진으로 동네 가게를 뽑습니다. 모드 2 `전국 브랜드 뽑기`는 전국 브랜드 캡슐과 2캡슐 비교를 유지합니다. 많이 불린 1위 캡슐은 무거워 집게에서 잘 미끄러집니다.
5. **`/bonjeon` 창업 본전** — 공정위 2025년 공시의 폐점·양도양수와 GenRank AI 순위를 맞춰 보고, 예산별 본전 개월을 계산합니다.

숨긴 주소(`/vs`, `/roulette`, `/updown`, `/gap`, `/rumor`)는 기존 기록을 유지하며, 첫 화면 탭에는 올리지 않습니다.

## 이 서비스가 찾아낸 새로운 사실과 근거

아래 숫자는 2026년 12월 27일 에디션 화면과 공공 API 응답을 교차한 값입니다. 실제 품질·판매 순위가 아닙니다.

- **지역별 AI 언급 집중도와 외부 리뷰 출처 비중.** AI 지오게서 1라운드 단서에서 상위 가게 세 곳(나인유·나인힐·메이즈메이즈)이 각각 답변의 33%를 차지했고, 확인된 출처 중 외부 리뷰·블로그 비중은 29%였습니다. 같은 에디션의 강남 카페 칸에서는 AI 1위 셀렉티드닉스 언급이 67%, 외부 리뷰·블로그 출처가 35%였습니다. 출처: GenRank.com `GET /questions/{leaf}--{region}/results`.
- **국토부 아파트 1채 실거래가 대비 AI 1위 브랜드 창업비 환산.** 강남 최근 아파트 평균 매매가 27.1억(거래 70건)을 대표 업종 컴포즈커피 공정위 창업비 8,348만 원으로 나누면, 강남 아파트 1채 실거래가(27.1억) = AI 1위 카페 약 32개 창업비입니다. 출처: 국토교통부 아파트 매매 실거래가, 공정거래위원회 가맹사업 정보공개서 2025, GenRank.com.
- **AI 1위와 공정위 폐점·양도양수 비율.** 카페 AI 1위 컴포즈커피는 작년에 문을 닫은 곳 32곳보다 가게를 남에게 넘긴 곳 381곳이 약 12배 많고, 가맹점 2,649곳 가운데 413곳(15.6%)이 문을 닫거나 넘어갔습니다. 본전은 약 25개월로, 3위 메가커피(폐점 13 + 양도양수 441, 13.7%, 본전 약 16개월)보다 약 9개월 더 걸립니다. 출처: 공정거래위원회 가맹사업거래 정보공개서 2025, GenRank.com 주간 순위.
- **블라인드 매물의 순위·출처만으로 본 첫 단서.** 경매장 1라운드 매물은 외식 프랜차이즈 AI 언급 순위 42위, AI 10/192, 출처 중 블로그·외부 리뷰 비중 10%만 공개합니다. 입찰이 확정된 뒤에야 실제 브랜드와 창업비·폐점·양도양수가 열립니다. 출처: GenRank.com, 공정거래위원회 정보공개서.

공공 API 호출(`FTC_DATA_API_KEY` / `DATA_GO_KR_API_KEY`)은 서버에서만 수행합니다.

## 디자인 시스템 & 모바일 390px 완성도

- **글꼴:** 제목과 큰 숫자는 `Gmarket Sans`, 본문과 버튼은 `SUITE`입니다. `@font-face`로 로컬 woff2를 불러오고, 순위·개월 수는 `tabular-nums`로 자리를 고정합니다.
- **색:** 바탕 크림 `#F5EEDB`, 카드 `#F7F2E7`, 기계 레드 `#D63329`, 글자와 주요 버튼 딥그린 `#1F4D3E`, 링크 코랄 `#B84A39`입니다.
- **여백:** 카드 안쪽 16px, 카드 사이 12px입니다. 모달과 하단 조작은 `env(safe-area-inset-*)`만큼 띄웁니다.
- **2단 스티키 헤더:** 767px 이하에서 윗줄 48px은 메뉴·언어·문의, 아랫줄 30px은 다섯 탭과 `출처: GenRank.com`입니다. 390px에서는 탭이 가로로 스크롤되며 `scroll-snap-type: x mandatory`로 맞춰지고, 출처 줄은 잘리지 않습니다.
- **Portal 모달:** 결과·상품 창은 `document.body`로 올려 `z-index: 100`에 둡니다. 헤더(`z-index: 36`)보다 위에 열립니다.
- **인트로:** 첫 방문 `/`에서만 `VillageIntroOverlay`가 `public/intro.mp4`를 재생합니다. 아래 스크린샷은 `rankvillage:intro-seen:v1`을 저장한 뒤 실제 화면을 찍었습니다.

| AI 지오게서 390px | AI 부루마블 390px | 블라인드 경매장 390px |
| --- | --- | --- |
| ![AI 지오게서 모바일](docs/mobile-geoguessr.png) | ![AI 부루마블 모바일](docs/mobile-marble.png) | ![블라인드 경매장 모바일](docs/mobile-auction.png) |

| 순위뽑기 390px | 창업 본전 390px |
| --- | --- |
| ![순위뽑기 모바일](docs/mobile-claw.png) | ![창업 본전 모바일](docs/mobile-bonjeon.png) |

## 안정성 & GenRank.com 연결

- **`DataStatusNotice` 3종.** 다섯 탭 모두 빈 결과(`empty`), 2.5초 이상 지연(`slow`), API 오류(`error`)를 같은 안내 상자로 보여 줍니다. 빈 결과에는 다른 동네·조건으로 바꾸는 버튼이 있고, 오류에는 `다시 시도` 버튼이 있습니다.
- **SSR 첫 HTML.** 서버가 그린 첫 문서에 `"불러오는 중"` 문구를 넣지 않습니다. 지오게서 단서, 부루마블 강남 카드, 경매장 1라운드 매물, 순위뽑기 기본 동네, 창업 본전 비교가 첫 HTML에 들어 있습니다.
- **1:1 기록 링크.** 데이터를 보여 주는 카드·결과·모달마다 해당 GenRank.com 페이지로 가는 `GenRank 기록 ↗` 텍스트 링크를 붙입니다. 화면마다 `출처: GenRank.com`과 `2026년 12월 27일 에디션`을 유지합니다.
- **공개 시연 영상:** [https://youtube.com/shorts/iOh1PAaCjMY](https://youtube.com/shorts/iOh1PAaCjMY)

## 로컬 실행

```bash
npm install
copy .env.example .env.local
```

`.env.local`에 `GENRANK_API_KEY`를 넣습니다. 공공 API는 `FTC_DATA_API_KEY` 또는 `DATA_GO_KR_API_KEY`를 넣습니다. 문의를 텔레그램으로 받으려면 `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`를 넣습니다. 키는 서버에서만 읽고 `NEXT_PUBLIC_`로 노출하지 않습니다. `.env.local`과 `.cache`는 Git에 올리지 않습니다.

```bash
npm run dev
```

브라우저에서 `http://localhost:3000`을 엽니다.

타입 검사와 빌드:

```bash
npx tsc --noEmit
npm run build
```

## 사용 GenRank API v2 경로

- `GET /runs`
- `GET /categories`
- `GET /categories/{key}/rankings`
- `GET /categories/{key}/graph`
- `GET /categories/{key}/citations`
- `GET /categories/{key}/matrix`
- `GET /categories/{key}/questions`
- `GET /entities/{id}/overview`
- `GET /regions`
- `GET /questions/{slug}/results`

지역 질문은 `{leaf}--{region}` 슬러그로 읽습니다. 예: `GET /questions/places-cafes--seoul-gangnam/results?language=ko`.

웹 원문 주소는 `https://www.genrank.com/ko-kr/c/{key}`, `/ko-kr/e/{slug}`, `/ko-kr/q/{slug}`, `/ko-kr/w/{week}/c/{key}` 규칙을 따릅니다.

## 화면 주소

- `/` AI 지오게서
- `/marble` AI 부루마블
- `/auction` 블라인드 경매장
- `/claw` 순위뽑기
- `/bonjeon` 창업 본전
- `/category/[key]`
- `/machine/[category]`
- `/machine/[category]/[week]`
- `/brand/[id]`
- `/q/[slug]`
- `/sitemap.xml`
- `/api/marble` 동네 칸 기록
- `/api/auction` 블라인드 매물·정체 공개
- `/api/claw-local` 동네·날씨 캡슐
- `/api/feedback` 문의 전송

검색·공유 주소는 `https://rank-village.vercel.app`으로 고정합니다. 사이트맵에는 `/marble`, `/auction`이 포함됩니다.

## 캐시

서버 캐시는 `.cache/genrank`에 먼저 쓰고, 쓸 수 없으면 `/tmp/genrank-cache`, 그래도 안 되면 메모리에 둡니다. `/runs`에서 새 `completed` 주가 확인되면 이전 주 캐시를 신선한 값으로 보지 않습니다.

## AI 도구 사용 범위

화면 구성, Canvas 인형 드로잉, 물리 규칙, 문구 초안 작성에 AI 코딩 도구를 사용했습니다. 브랜드명, 순위, 동시 언급, 인용 출처는 GenRank.com API v2 응답만 사용하며 목업 순위를 넣지 않았습니다.

GenRank.com 개발 공모전 2027 출품작입니다. 출처: GenRank.com
