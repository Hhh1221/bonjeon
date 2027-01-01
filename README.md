# 랭크빌리지

랭크빌리지(RankVillage)는 전국 84개 지역·91개 업종에서 AI가 어떤 가게와 브랜드를 자주 부르는지, 실제 인용 글과 공정위 가맹 실측 데이터를 표나 대시보드 대신 직접 확인·체험·대조하는 8부스 웹 서비스입니다.

## 대상 사용자와 여는 순간

가맹 계약 전날 밤의 예비 창업자가 엽니다.

첫 화면(`/`, `AI가 미는 우리 동네 가게`)은 이 순서로 바로 쓸 수 있습니다.

- **한 줄 소개** — "계약 전날 밤, AI가 이 동네에서 가장 많이 부른 가게와 그 근거를 30초 만에 확인합니다. 전국 84개 지역 · 91개 업종."
- **바로 고르기** — 첫 화면에 서울 강남·부산 서면·대구·제주 버튼과 시도·지역·업종 선택이 있고, 기본값 서울 강남 카페 결과가 첫 HTML에 들어 있습니다.
- **이번 주 발견** — "강남구 카페 AI 답변은 상위 2곳(셀렉티드닉스·알베르)에 집중됐고, 확인된 출처 중 블로그·외부 리뷰가 35%입니다. 전국 프랜차이즈 1곳 vs 이 지역 로컬 32곳."
- **지금 할 일** — 결과 바로 아래에 현장 확인 질문 3개와 `이 동네 답사·계약 전 확인표 복사` 버튼, `순위뽑기에서 캡슐 뽑아보기`, `창업 본전에서 예산 계산하기`가 있습니다.
- **다시 찾아올 이유** — `내 동네 핀 저장`을 누르면 브라우저에 남고, 다음 주 일요일 새 에디션에서 새로 들어온 가게·빠진 가게를 첫 화면에서 비교합니다.

순위뽑기 기계는 `/claw`에 있습니다.

데이터 출처: GenRank.com API, 공정거래위원회 가맹사업거래 정보공개서

## 안 될 때 (빈 결과·오류)

- 그 지역·업종에 이번 주 AI가 부른 가게가 없으면 `이 지역·업종에서는 이번 주 AI가 부른 가게 기록이 없습니다`를 보여 주고 서울 강남·부산 서면·대구·제주 버튼을 띄웁니다.
- 10초 안에 응답이 없으면 `이 동네 기록을 맞추고 있습니다`를 보여 주다가, 실패하면 `이 동네 기록을 받지 못했습니다. 다른 지역을 골라 다시 열어 주세요`와 다른 동네 버튼을 보여 줍니다.
- 목록에 없는 지역·업종이면 `이 지역은 목록에 없습니다`·`이 동네에서는 그 업종 기록이 아직 없습니다`라고 알려 줍니다.
- 그 밖의 부스도 빈 기록이면 `machineEmpty`·`bonjeonEmpty`·`citationsEmpty`·`vsEmpty`·`catalogGroupEmpty`처럼 빈 결과 문구와 다음에 고를 곳을 함께 보여 줍니다.

## 디자인 시스템 & 모바일(390px) 구성

- **글꼴:** 제목과 큰 숫자는 `Gmarket Sans`, 본문과 버튼은 `SUITE`입니다. 순위와 개월 수가 흔들리지 않게 고정폭 숫자(`tabular-nums`)를 씁니다.
- **색:** 바탕 크림 `#F5EEDB`, 카드 `#F7F2E7`, 기계 레드 `#D63329`, 글자와 주요 버튼 딥그린 `#1F4D3E`, 링크와 오답 코랄 `#B84A39`입니다.
- **여백과 safe-area:** 카드 안쪽은 16px, 카드 사이는 12px입니다. 결과 카드와 내 기록 창은 `env(safe-area-inset-*)`만큼 띄우고 높이를 화면의 85%로 묶어, 노치와 홈 바에 닫기 버튼이 가리지 않습니다.
- **2단 헤더:** 767px 이하에서 윗줄 48px은 메뉴·언어·문의, 아랫줄 30px은 부스 이름과 `출처: GenRank.com`입니다. 390px에서도 글자가 겹치지 않고 어느 화면에서나 출처가 보입니다.
- **브레이크포인트:** `globals.css`는 1024px에서 사이드바를 고정하고, 1023px 이하에서 서랍 메뉴로 바꿉니다. 767px 이하에서 상단을 2단으로 나누고, 390px에서 대결 카드를 한 줄로 쌓으며, 동네 가게 화면의 지역·업종 선택도 세로로 둡니다.

| 동네 가게 390px | 순위뽑기 390px | 순위 대결 390px | 창업 본전 390px |
| --- | --- | --- | --- |
| ![동네 가게 메인](docs/mobile-local.png) | ![순위뽑기 메인](docs/mobile-claw.png) | ![순위 대결 정답 공개](docs/mobile-vs.png) | ![창업 본전 비교](docs/mobile-bonjeon.png) |

![순위뽑기 시연](docs/demo-claw.gif)

공개 시연 영상: [https://youtube.com/shorts/whePVj8T_Oc](https://youtube.com/shorts/whePVj8T_Oc)

GenRank.com 개발 공모전 2027 출품작입니다. 순위뽑기(`/claw`)의 캡슐은 GenRank.com이 해당 주에 부른 실제 브랜드입니다. 출처: GenRank.com

많이 언급된 브랜드는 캡슐이 크고 무거워 집게가 올리는 도중 잘 미끄러집니다. 순위가 낮은 브랜드는 작은 희귀템입니다. 같은 브랜드의 다른 표기는 하나로 합치고, 유리창 아래쪽에 중력으로 쌓습니다. 뽑힌 캡슐 카드에는 `/matrix`의 AI별 언급 수와 `/citations` 출처를 그대로 적습니다. 1~2곳만 부른 브랜드는 `AI 사각지대 희귀템`으로 표시합니다. 이 기록은 실제 품질·판매 순위가 아닙니다.

## 조작

- `◀` `▶` 또는 키보드 방향키, A/D: 집게 이동. 버튼을 누르고 있으면 계속 움직입니다.
- `집게 내리기` 또는 Space/Enter: 집게를 내립니다.
- `기계 톡 치기`: 쌓인 인형을 흔듭니다. 모바일에서는 기기를 흔들어도 됩니다.
- `내 기록`: 매주 새 에디션이 올라오면 저장한 브랜드의 순위 변동을 다시 확인하는 계약 전 확인 기록입니다. 브라우저에만 저장됩니다.
- `소리 ON/OFF`: 동전, 이동, 미끄러짐, 성공 효과음을 켜고 끕니다. 첫 조작 때 소리가 켜집니다.
- 카테고리 종이 탭: 카페, 외식, 식당, 쇼핑 앱, 중고거래.

## 로컬 실행

```bash
npm install
copy .env.example .env.local
```

`.env.local`에 `GENRANK_API_KEY`를 넣습니다. 문의를 텔레그램으로 받으려면 `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`를 넣습니다. 키는 서버에서만 읽고 `NEXT_PUBLIC_`로 노출하지 않습니다. `.env.local`과 `.cache`는 Git에 올리지 않습니다.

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

지역 질문은 `{leaf}--{region}` 슬러그로 읽습니다. 예: `GET /questions/places-cafes--seoul-gangnam/results?language=ko`. 첫 화면은 서울 강남 카페 1곳만 서버에서 그리고, 다른 지역은 `/api/local-bias`로 받습니다.

웹 원문 주소는 `https://www.genrank.com/ko-kr/c/{key}`, `/ko-kr/e/{slug}`, `/ko-kr/q/{slug}`, `/ko-kr/w/{week}/c/{key}` 규칙을 따릅니다.

기계 카테고리 키:

- 카페: `places-cafes`
- 외식: `services-restaurant-brands`
- 식당: `places-dining`
- 쇼핑 앱: `software-ecommerce-shopping`
- 중고거래: `software-ecommerce-secondhand`
- 고양이: `animals-cats`
- 강아지: `animals-dogs`
- K-드라마: `content-tv-kdramas`
- 애니메이션: `content-tv-anime`
- 여행 국가: `places-travel-countries`
- 사교 활동: `activities-social`
- 웹 브라우저: `software-os-browsers`

상단 `랜덤`과 `전체`로 순위 브랜드가 있는 다른 카테고리 기계도 열 수 있습니다. 병의원·법률·금융 카테고리는 넣지 않습니다.

## 캐시

서버 캐시는 `.cache/genrank`에 먼저 쓰고, 쓸 수 없으면 `/tmp/genrank-cache`, 그래도 안 되면 메모리에 둡니다. `/runs`에서 새 `completed` 주가 확인되면 이전 주 캐시를 신선한 값으로 보지 않습니다. 응답에 `X-GenRank-Stale`가 있으면 이전 기록을 보여 준다는 안내를 붙입니다.

검색·공유 주소는 `https://rank-village.vercel.app`으로 고정합니다.

## 부스

1. `AI가 미는 우리 동네 가게` (`/`, 첫 화면) — GenRank.com 지역 API(`GET /regions`, `GET /questions/{leaf}--{region}/results`)로 84개 지역(시도 17·시군구 67) × 91개 업종의 AI 답변 쏠림을 바로 보여 줍니다. 동네와 업종을 고르면 상위 집중 가게, 전국 프랜차이즈 대 지역 로컬 비율, AI 답변에 인용된 실제 글(제목·도메인·원문 링크)이 즉시 표시됩니다. `내 동네 핀 저장`으로 매주 일요일 새 에디션 변동(신규 진입·이탈)을 첫 화면에서 다시 확인하고, `이 동네 답사·계약 전 확인표 복사`로 바로 행동할 수 있습니다.
2. `순위뽑기` (`/claw`) — GenRank.com AI 언급 순위를 캡슐 크기와 무게로 바꾼 레트로 뽑기 기계입니다. 6개 AI가 많이 부른 1위일수록 무거워져 집게에서 잘 미끄러집니다. 2개 이상 뽑으면 직전 브랜드와 바로 비교해 창업 본전으로 이어지며, `내 기록`에 자동 저장됩니다.
3. `순위 대결` (`/vs`) — 3문제 연속 라운드입니다. AI 6곳이 더 많이 부른 브랜드 맞히기와 `AI 답변이 가장 많이 참고한 출처는?` 문제를 통해 AI 답변의 실제 근거가 블로그·커뮤니티 글일 수 있음을 확인합니다.
4. `내 예산 룰렛` (`/roulette`) — 내 예산(5,000만 원~3억 원)으로 룰렛을 돌리면 업종·AI 브랜드와 공정위 실제 창업비를 대조한 레트로 창업 영수증이 즉시 출력됩니다.
5. `창업비 업다운` (`/updown`) — GenRank 상위 브랜드의 실제 공정위 창업비가 기준 금액보다 비싼지 싼지 연속 콤보로 맞히는 게임입니다.
6. `AI 1위, 실제로는?` (`/gap`) — GenRank 순위와 공정위(2025) 실측 데이터를 교차해 AI 언급은 높은데 폐점·명의변경이 많은 브랜드와, AI 순위는 낮지만 예상 본전이 빠른 브랜드를 업종별로 비교합니다.
7. `AI 소문방` (`/rumor`) — 업종별 GenRank 실제 인용 도메인 비중을 집계해 보여 주고, 3초 토글로 확인하는 출처 체크리스트 복사 기능을 제공합니다.
8. `창업 본전` (`/bonjeon`) — 공정위 정보공개서(2025)와 GenRank.com AI 순위를 대조해 발견 문장, 예산별 본전 기간, 폐점·명의변경 비율, 본사 상담 질문지 5개 복사 기능을 제공합니다.

뽑거나 확인한 브랜드는 브라우저의 `내 기록`(`rankvillage:log:v1`)에 남습니다. 카테고리를 바꿔도 기록은 유지됩니다.

## 화면 주소

- `/` AI가 미는 우리 동네 가게
- `/claw` 기본 카페 순위뽑기
- `/vs` 순위 대결 부스
- `/api/local-bias` 지역·업종 동네 가게 기록
- `/roulette` 내 예산 룰렛 부스
- `/updown` 창업비 업다운 부스
- `/gap` AI 1위, 실제로는? 부스
- `/rumor` AI 소문방 부스
- `/bonjeon` 창업 본전 부스
- `/category/[key]`
- `/machine/[category]`
- `/machine/[category]/[week]`
- `/brand/[id]`
- `/q/[slug]`
- `/api/feedback` 문의 전송

## AI 도구 사용 범위

화면 구성, Canvas 인형 드로잉, 물리 규칙, 문구 초안 작성에 AI 코딩 도구를 사용했습니다. 브랜드명, 순위, 동시 언급, 인용 출처는 GenRank.com API v2 응답만 사용하며 목업 순위를 넣지 않았습니다.
