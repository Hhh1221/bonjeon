# 랭크빌리지

## 대상 사용자와 여는 순간

가맹 계약 전날 밤의 예비 창업자가 엽니다.
첫 화면은 `AI가 미는 우리 동네 가게`입니다. 전국 84개 지역에서 AI가 어떤 가게를 자주 부르는지, 인용한 글과 함께 보여드려요. 순위뽑기 기계는 `/claw`에 있습니다.

## 디자인 시스템 & 모바일(390px) 구성

- **글꼴:** 제목과 큰 숫자는 `Gmarket Sans`, 본문과 버튼은 `SUITE`입니다. 순위와 개월 수가 흔들리지 않게 고정폭 숫자(`tabular-nums`)를 씁니다.
- **색:** 바탕 크림 `#F5EEDB`, 카드 `#F7F2E7`, 기계 레드 `#D63329`, 글자와 주요 버튼 딥그린 `#1F4D3E`, 링크와 오답 코랄 `#B84A39`입니다.
- **여백과 safe-area:** 카드 안쪽은 16px, 카드 사이는 12px입니다. 결과 카드와 내 기록 창은 `env(safe-area-inset-*)`만큼 띄우고 높이를 화면의 85%로 묶어, 노치와 홈 바에 닫기 버튼이 가리지 않습니다.
- **2단 헤더:** 767px 이하에서 윗줄 48px은 메뉴·언어·문의, 아랫줄 30px은 부스 이름과 `출처: GenRank.com`입니다. 390px에서도 글자가 겹치지 않고 어느 화면에서나 출처가 보입니다.
- **브레이크포인트:** `globals.css`는 1024px에서 사이드바를 고정하고, 1023px 이하에서 서랍 메뉴로 바꿉니다. 767px 이하에서 상단을 2단으로 나누고, 390px에서 대결 카드를 한 줄로 쌓으며, 동네 가게 화면의 지역·업종 선택도 세로로 둡니다.

| 순위뽑기 390px | 순위 대결 390px | 창업 본전 390px | 시연 |
| --- | --- | --- | --- |
| ![순위뽑기 메인](docs/mobile-claw.png) | ![순위 대결 정답 공개](docs/mobile-vs.png) | ![창업 본전 비교](docs/mobile-bonjeon.png) | ![순위뽑기 시연](docs/demo-claw.gif) |

공개 시연 영상: [https://youtube.com/shorts/whePVj8T_Oc](https://youtube.com/shorts/whePVj8T_Oc)

GenRank.com 개발 공모전 2027 출품작입니다. 화면 전체가 레트로 순위 뽑기 기계 한 대이고, 기계 속 인형은 GenRank.com이 해당 주에 부른 실제 브랜드입니다. 출처: GenRank.com

많이 언급된 브랜드는 인형이 크고 무거워 집게가 올리는 도중 잘 미끄러집니다. 순위가 낮은 브랜드는 작은 희귀템입니다. 같은 브랜드의 다른 표기는 하나로 합치고, 유리창 아래쪽에 중력으로 쌓습니다. 뽑힌 인형 카드에는 `/matrix`의 AI별 언급 수와 `/citations` 출처를 그대로 적습니다. 1~2곳만 부른 브랜드는 `AI 사각지대 희귀템`으로 표시합니다. 이 기록은 실제 품질·판매 순위가 아닙니다.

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

1. `AI가 미는 우리 동네 가게` (`/`) — 이 동네에서 AI가 어떤 가게를 자주 부르는지, 인용한 글과 함께 보여드려요.
2. `순위뽑기` (`/claw`) — AI가 많이 부른 1위는 묵직해서 집게에서 자꾸 미끄러집니다.
3. `순위 대결` (`/vs`) — 둘 중 AI 6곳이 더 많이 부르는 곳, 딱 하나만 눌러보세요.
4. `내 예산 룰렛` (`/roulette`) — 내 예산을 고르고 룰렛을 돌리면 AI 브랜드 창업 영수증이 바로 출력됩니다.
5. `창업비 업다운` (`/updown`) — AI가 많이 부른 브랜드의 실제 창업비가 기준보다 비싼지 싼지 맞히는 연속 콤보 게임입니다.
6. `AI 1위, 실제로는?` (`/gap`) — AI 순위와 실제 폐점·본전이 얼마나 다른지 업종별로 비교해 보세요.
7. `AI 소문방` (`/rumor`) — AI가 뭘 읽고 1위로 뽑았는지, 내 매장 출처가 얼마나 남았는지 봅니다.
8. `창업 본전` (`/bonjeon`) — 문 닫은 가게보다 남에게 넘긴 가게가 몇 배나 많은지 열어보세요.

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
