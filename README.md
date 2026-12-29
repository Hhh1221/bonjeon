# 랭크빌리지

## 대상 사용자와 여는 순간

프랜차이즈 계약을 앞두고 AI 추천 브랜드가 실제로 안전한지 확인하려는 예비 창업자, 그리고 AI가 자주 언급하는 브랜드 순위를 직접 만져보고 싶은 이용자가 엽니다.
AI 순위를 믿기 전에 이 첫 화면에서 캡슐을 직접 뽑고, 기계 아래 기록과 공정위 폐점·양도양수를 대조합니다.
대상은 계약 직전의 예비 창업자와, 순위를 직접 만져 보고 싶은 호기심 많은 이용자입니다.

## 디자인 시스템 & 모바일(390px) 구성

크림 `#F7F2E7`, 코랄 `#B84A39`, 딥그린 `#1F4D3E`를 씁니다. 제목은 `Gmarket Sans`, 본문은 `SUITE`입니다. 그라데이션과 이모지는 쓰지 않습니다. 모바일 `390px`에서도 헤더의 `랭크빌리지`, 기계, 조작 버튼이 한 흐름으로 이어집니다.

| 순위뽑기 390px | 뽑기 결과 390px | 창업 본전 390px | 시연 |
| --- | --- | --- | --- |
| ![순위뽑기 메인](docs/mobile-gacha.png) | ![뽑기 결과 카드](docs/mobile-result.png) | ![창업 본전 비교](docs/mobile-bonjeon.png) | ![순위뽑기 시연](docs/demo-claw.gif) |

## 모바일(390px) 실제 화면

| 순위뽑기 | 뽑기 결과 | 창업 본전 |
| --- | --- | --- |
| ![순위뽑기 메인](docs/mobile-gacha.png) | ![뽑기 결과 카드](docs/mobile-result.png) | ![창업 본전 비교](docs/mobile-bonjeon.png) |

GenRank.com 개발 공모전 2027 출품작입니다. 화면 전체가 레트로 순위 뽑기 기계 한 대이고, 기계 속 인형은 GenRank.com이 해당 주에 부른 실제 브랜드입니다. 출처: GenRank.com

많이 언급된 브랜드는 인형이 크고 무거워 집게가 올리는 도중 잘 미끄러집니다. 순위가 낮은 브랜드는 작은 희귀템입니다. 같은 브랜드의 다른 표기는 하나로 합치고, 유리창 아래쪽에 중력으로 쌓습니다. 뽑힌 인형 카드에는 `/matrix`의 AI별 언급 수와 `/citations` 출처를 그대로 적습니다. 1~2곳만 부른 브랜드는 `AI 사각지대 희귀템`으로 표시합니다. 이 기록은 실제 품질·판매 순위가 아닙니다.

## 조작

- `◀` `▶` 또는 키보드 방향키, A/D: 집게 이동. 버튼을 누르고 있으면 계속 움직입니다.
- `집게 내리기` 또는 Space/Enter: 집게를 내립니다.
- `기계 톡 치기`: 쌓인 인형을 흔듭니다. 모바일에서는 기기를 흔들어도 됩니다.
- `내 기록`: 뽑거나 확인한 브랜드와 저장 당시 순위를 봅니다. 기록은 브라우저에만 저장되고, 카테고리를 바꿔도 유지됩니다.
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
- `GET /questions/{slug}/results`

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

1. `순위뽑기` (`/`) — AI 언급이 많을수록 무거워지는 캡슐 뽑기
2. `순위 대결` (`/vs`) — 두 브랜드 중 6개 AI가 더 많이 말한 곳 맞히기
3. `창업 본전` (`/bonjeon`) — 가맹 계약 전 폐점·양도양수·본전 계산

뽑거나 확인한 브랜드는 브라우저의 `내 기록`(`rankvillage:log:v1`)에 남습니다. 카테고리를 바꿔도 기록은 유지됩니다.

## 화면 주소

- `/` 기본 카페 기계
- `/vs` 순위 대결 부스
- `/bonjeon` 창업 본전 부스
- `/category/[key]`
- `/machine/[category]`
- `/machine/[category]/[week]`
- `/brand/[id]`
- `/q/[slug]`
- `/api/feedback` 문의 전송

## AI 도구 사용 범위

화면 구성, Canvas 인형 드로잉, 물리 규칙, 문구 초안 작성에 AI 코딩 도구를 사용했습니다. 브랜드명, 순위, 동시 언급, 인용 출처는 GenRank.com API v2 응답만 사용하며 목업 순위를 넣지 않았습니다.
