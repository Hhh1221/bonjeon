# 창업 본전 (BONJEON)

예비 창업자가 가맹 계약 전에 GenRank.com AI 브랜드 언급 기록과 공정거래위원회 가맹사업 정보공개서의 실제 창업비·평균매출·폐점률을 대조하는 웹 서비스입니다. 출처: GenRank.com

## 화면

Desktop 1280px

![첫 화면 데스크톱](docs/screenshots/home-1280.png)

![업종 허브 데스크톱](docs/screenshots/category-1280.png)

Mobile 390px

![첫 화면 모바일](docs/screenshots/home-390.png)

![업종 허브 모바일](docs/screenshots/category-390.png)

## 디자인 시스템

실제 CSS 변수와 수치는 `app/globals.css` 기준입니다.

- 배경: `--paper #f2f1ee`. 카드 면 `--card #ffffff`, 입력·칩 면 `#f7f6f3`. 본문 `--ink #1b1a17`, 보조 `--muted #8a857c`, 선 `--line #e6e3dc`, 트랙 `--track #e9e7e1`.
- 메인 `--green #1f4d3e`, 포인트 `--terracotta #b85a44`. 카드 그림자 `--shadow: 0 1px 2px rgba(0,0,0,0.03), 0 4px 20px rgba(0,0,0,0.04)`.
- 본문 폰트 `Pretendard`, `"Apple SD Gothic Neo"`, `"Malgun Gothic"`. 본문 15px / 행간 1.47 / 자간 기본. `h1` 28px·행간 1.22·자간 `-0.04em`. `h2` 17px·행간 1.32·자간 `-0.04em`. 비교 결과 헤드라인 23px·행간 1.28·자간 `-0.04em`. 첫 화면 핵심 팩트 13px·행간 1.4·굵기 600. 리드·보조 13px·행간 1.45. 첫 SSR HTML `lang`은 `ko`.
- 그라데이션, 이모지, 글래스(반투명 블러) 박스는 쓰지 않습니다.
- 레이아웃: 본문 `.wrap`은 `min(460px, calc(100% - 24px))` 한 열. 데스크톱 1280px에서도 같은 460px 열을 가운데 둡니다. 카드 반지름 20px, 카드 안쪽 좌우 20px, 카드 사이 12px, 칩·버튼 간격 6~8px.
- 브레이크포인트: `max-width: 420px`에서 정렬 줄을 세로로 쌓고 터치 영역을 44px로 올립니다. `max-width: 400px`에서 비교 그리드를 1열로 바꿉니다. 390px에서는 가로 스크롤이 없고, 주요 버튼·탭·칩·언어 선택은 최소 44px, 배달 세부 입력은 1열입니다. 상권 조건 입력칸은 16px·최소 높이 44px입니다. 본문은 `word-break: keep-all`입니다.

## 검색 노출

- `/` : `generateMetadata`가 예산·업종·A/B 쿼리에 따라 title/description을 바꾸고, OG 이미지는 `/opengraph-image`입니다.
- `/category/[key]` : 업종 이름으로 title/description을 만들고, OG 이미지는 `/category/[key]/opengraph-image`입니다.
- `/brand/[id]` : 브랜드 이름·언급 순위로 title/description을 만들고, OG 이미지는 `/brand/[id]/opengraph-image`입니다.
- `/q/[slug]` : 질문 문구로 title/description을 만들고, OG 이미지는 `/q/[slug]/opengraph-image`입니다.

런타임은 서버의 GenRank.com API v2 응답과 `data/ftc-franchises.json`만 읽습니다. 공정위 Open API는 로컬 수집 스크립트에서만 호출합니다.

## 사용

- 첫 화면에서 창업 예산, 업종, 후보 브랜드 2곳, 예상 순이익률을 고르면 본전 회수 기간과 예산 대비 추가 자금이 바로 바뀝니다.
- 첫 화면 순서는 한 줄 헤드라인과 핵심 발견 한 줄, 지난 저장 조건 → 예산 슬라이더 → 운영·정렬·업종·후보·마진 설정 → 비교 결과와 링크·질문지 복사 → 전체 역전 통계와 역전 발견 카드입니다. 전체 통계는 본전만 비교한 역전과 본전 또는 폐점률 기준 역전을 나눠 보여 줍니다. 가맹점 100곳 미만 브랜드는 대표 역전 헤드라인에서 빼고, 목록에는 `(가맹점 N곳 · 표본 적음)`을 붙입니다.
- 마지막 조건은 브라우저 `localStorage`의 `bonjeon.lastCondition`에 저장하고, 다시 열면 불러오기와 측정 주 변경 여부를 보여 줍니다.
- 비교 주소는 `/?budget=10000&cat=places-cafes&a=...&b=...` 형식이며, 서버 저장 없이 같은 화면을 복원합니다.
- 업종 허브는 `/category/[key]`, 브랜드 대조는 `/brand/[id]`, 측정 질문은 `/q/[slug]` 입니다. 예전 `/e/[id]`는 `/brand/[id]`로 넘어갑니다.

## 로컬 실행

```bash
npm install
copy .env.example .env.local
```

`.env.local`에 `GENRANK_API_KEY`와, 공정위 수치를 다시 받을 때만 `FTC_DATA_API_KEY`를 넣습니다. GenRank 키는 [https://www.genrank.com/api-key](https://www.genrank.com/api-key), 공정위 키는 공공데이터포털에서 발급합니다. 키는 서버와 수집 스크립트에서만 읽고 `NEXT_PUBLIC_`로 노출하지 않습니다. `.env.local`은 Git에 올리지 않습니다.

공정위 수치를 다시 받을 때:

```bash
node scripts/fetch-ftc.mjs
```

```bash
npm run dev
```

브라우저에서 `http://localhost:3000`을 엽니다.

프로덕션:

```bash
npm run build
npm start
```

타입 검사:

```bash
npx tsc --noEmit
```

## 환경변수

`.env.example` 기준입니다.

| 이름 | 필수 | 설명 |
| --- | --- | --- |
| `GENRANK_API_KEY` | 예 | 서버에서만 쓰는 GenRank.com API v2 키. Vercel 배포 시 이 값만 넣어도 화면이 동작합니다. |
| `FTC_DATA_API_KEY` | 수집 시 | 공공데이터포털 공정거래위원회 Open API 키. 런타임은 `data/ftc-franchises.json`만 읽습니다. |
| `NEXT_PUBLIC_SITE_URL` | 아니오 | 배포 주소. 비워 두거나 localhost이면 Vercel의 `VERCEL_URL`을 씁니다. |

## Vercel 배포

1. GitHub 저장소에 `.env.local`과 `.cache`가 없는지 확인합니다.
2. Vercel 프로젝트 환경변수에 `GENRANK_API_KEY`를 넣습니다.
3. 커스텀 도메인을 쓰면 `NEXT_PUBLIC_SITE_URL`에 그 주소를 넣습니다. 넣지 않으면 `VERCEL_URL`로 OG 이미지와 사이트맵을 만듭니다.

서버리스 파일시스템은 프로젝트 루트가 읽기 전용입니다. GenRank 응답은 메모리와 Next.js `revalidate`에 두고, 파일 쓰기가 되면 `/tmp/genrank-cache`에 저장합니다.

## 사용한 GenRank.com API 경로

Base URL: `https://www.genrank.com/api/v2`  
모든 요청은 GET이며 `language=ko`와 `Authorization: Bearer` 키를 서버에서만 붙입니다.

- `GET /runs?language=ko&weeks=6&scope=national`
- `GET /categories?language=ko&limit=1000`
- `GET /regions?language=ko`
- `GET /categories/{key}/rankings?language=ko&week={week}&limit=24`
- `GET /categories/{key}/graph?language=ko&nodes=50&min_answers=2&domains=10`
- `GET /categories/{key}/citations?language=ko&week={week}&limit=20&urls=3`
- `GET /entities/{id}/overview?language=ko`
- `GET /questions/{slug}/results?language=ko&week={week}`

문서: [https://www.genrank.com/api/v2/docs.md](https://www.genrank.com/api/v2/docs.md)

이번 대조에 쓰는 업종은 캐시된 `services-restaurant-brands`(외식 프랜차이즈), `places-cafes`(카페 및 베이커리), `places-dining`(식당)과 각 그래프 노드, 에디션 `2026-12-27`입니다. `places-dining-korean` 등 요청 업종은 로컬 순위 캐시가 없어 수집 때 건너뛰었습니다.

## 공정거래위원회 공공데이터 출처·수집 방법

- 브랜드별 가맹점 현황: [https://www.data.go.kr/data/15110241/openapi.do](https://www.data.go.kr/data/15110241/openapi.do)  
  `GET https://apis.data.go.kr/1130000/FftcBrandFrcsStatsService/getBrandFrcsStats`  
  파라미터: `serviceKey`, `pageNo`, `numOfRows`, `resultType=json`, `yr`  
  이용허락범위 제한 없음
- 브랜드별 창업 금액 현황: [https://www.data.go.kr/data/15110265/openapi.do](https://www.data.go.kr/data/15110265/openapi.do)  
  `GET https://apis.data.go.kr/1130000/FftcBrandFntnStatsService/getBrandFntnStats`  
  파라미터: `serviceKey`, `pageNo`, `numOfRows`, `resultType=json`, `yr`  
  이용허락범위 제한 없음

`scripts/fetch-ftc.mjs`가 `.env.local`의 `FTC_DATA_API_KEY`로 2025년 공시를 먼저 받고, 행이 없으면 이전 연도를 받습니다. 금액 단위는 천원입니다. 가맹점 수, 신규개점, 계약종료, 계약해지, 명의변경, 평균매출, 면적단위평균매출, 가맹금액·교육금액·기타금액·합계금액을 저장합니다. 폐점 건수는 계약종료+계약해지입니다.

브랜드 매칭은 괄호·공백을 지운 뒤 동일 브랜드만 연결합니다. 예: `메가엠지씨커피`↔`메가커피`, `투썸플레이스`↔`투썸`, `이디야커피`↔`이디야`, `비비큐(BBQ)`↔`BBQ`, `비에이치씨(BHC)`↔`bhc`. 비슷한 다른 브랜드는 붙이지 않습니다. 결과는 `data/ftc-franchises.json`에 기준 연도, 수집 시각, 공식 출처 URL과 함께 저장합니다. 이 JSON은 저장소에 포함합니다.

정보공개서 열람: [https://franchise.ftc.go.kr](https://franchise.ftc.go.kr)

## 캐싱 전략

- Next.js `revalidate`와 프로세스 메모리, 로컬 `.cache/genrank` 파일 캐시를 함께 씁니다.
- 프로젝트 루트에 쓸 수 없으면 `/tmp/genrank-cache`로 넘기고, 그것도 안 되면 메모리 캐시만 씁니다.
- 캐시 레코드는 측정 주 `weekStart`(`week_start` / asOf)를 함께 저장합니다. `/runs`에서 새 측정 주가 `completed`가 되면 `cached.weekStart`가 최신 주와 달라져 기존 캐시를 버리고 새 주 응답으로 자동 갱신합니다.
- `/runs`로 새 측정 주가 `completed`가 되면 이후 데이터 캐시를 그 주에 맞춰 다시 읽습니다.
- 첫 화면의 "AI 언급 순위 vs 실제 본전 역전 발견" 카드와 전체 역전 통계는 이 실시간 순위·점수·측정 주와 공정위 정적 JSON을 `lib/rankGap.ts`에서 결합해 계산합니다. API 응답이 없거나 순위 배열이 비면 계산하지 않고 안내 문구만 보여 줍니다. 전체 통계는 정적 JSON 순위가 아니라 이번 주 API `rank`만 씁니다.
- 한국어 지수는 일요일 00:00 KST에 주가 바뀝니다. 일요일에는 같은 주 기록이 있으면 호출을 아끼고, 기록이 없을 때만 서버 키로 한 번 받아 캐시합니다.
- 공정위 수치는 수집 스크립트가 만든 정적 JSON만 읽습니다. 화면을 열 때마다 공공데이터 API를 다시 호출하지 않습니다.
- 응답이 느리거나 429/503이어도 남아 있는 캐시가 있으면 그 기록을 보여 주고, 없으면 한국어 안내와 다시 시도 버튼을 보여 줍니다.
- `X-GenRank-Stale`이 오면 이전 계산 시각을 화면에 밝힙니다.
- GenRank 원시 응답 캐시(`.cache`)는 지수 전체 재배포에 해당하므로 GitHub에 올리지 않습니다.

## AI 도구 사용 범위

- 사용한 도구: Cursor 코딩 보조
- 사용한 범위: 기획 정리, 코드 초안 작성, UI 다듬기
- 사람이 직접 확인한 부분: 화면 문구와 계산식, GenRank.com API v2 응답, 공정거래위원회 공공데이터포털 2025년 공시 수치

실제 순위·창업비·매출·폐점 숫자는 AI가 만든 값이 아니라 GenRank API v2와 공정위 공공데이터로 검증한 기록입니다.

## GenRank.com 및 공정거래위원회

GenRank.com은 주요 AI 서비스에 같은 질문을 보내고, 답변에 나온 브랜드를 집계해 공개하는 지수입니다. 창업 본전은 그 언급 기록과 공정거래위원회 가맹사업 정보공개서 공개 수치를 나란히 보여 줍니다.

화면에 순위를 적을 때는 카테고리와 에디션 날짜를 함께 적습니다. 이 숫자는 해당 에디션에 측정된 기록이며, 실제 제휴나 품질 순위가 아닙니다.

출처 표기: **출처: GenRank.com**
