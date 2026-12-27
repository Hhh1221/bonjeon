import fs from "fs";
import path from "path";

const FRCS_PATH = "FftcBrandFrcsStatsService/getBrandFrcsStats";
const FNTN_PATH = "FftcBrandFntnStatsService/getBrandFntnStats";
const SOURCE_FRCS = "https://www.data.go.kr/data/15110241/openapi.do";
const SOURCE_FNTN = "https://www.data.go.kr/data/15110265/openapi.do";
const PAGE_SIZE = 1000;

const CATEGORY_KEYS = [
  "services-restaurant-brands",
  "places-cafes",
  "places-dining",
  "places-dining-korean",
  "places-dining-western",
  "places-dining-chinese",
  "places-dining-japanese",
  "places-study-cafes",
];

function decodeCacheName(file) {
  try {
    return Buffer.from(file.replace(/\.json$/, ""), "base64url").toString("utf8");
  } catch {
    return "";
  }
}

function findCacheFile(categoryKey, kind) {
  const dir = ".cache/genrank";
  const needle = `/categories/${categoryKey}/${kind}`;
  for (const file of fs.readdirSync(dir)) {
    const key = decodeCacheName(file);
    if (key.startsWith(needle)) return path.join(dir, file);
  }
  return null;
}

function readBrandPack(categoryKey) {
  const rankingFile = findCacheFile(categoryKey, "rankings");
  const graphFile = findCacheFile(categoryKey, "graph");
  if (!rankingFile && !graphFile) return null;
  const rankingJson = rankingFile ? JSON.parse(fs.readFileSync(rankingFile, "utf8")) : null;
  const graphJson = graphFile ? JSON.parse(fs.readFileSync(graphFile, "utf8")) : null;
  const category = rankingJson?.body?.category || graphJson?.body?.category || { key: categoryKey, name_ko: categoryKey, name_en: categoryKey };
  const weekStart = rankingJson?.body?.week_start || rankingJson?.weekStart || graphJson?.body?.window?.week_start || "2026-12-27";
  const rows = [];
  const seen = new Set();
  for (const rank of rankingJson?.body?.rankings || []) {
    if (seen.has(rank.id)) continue;
    seen.add(rank.id);
    rows.push(rank);
  }
  for (const node of graphJson?.body?.nodes || []) {
    if (seen.has(node.id)) continue;
    seen.add(node.id);
    rows.push(node);
  }
  return { weekStart, category, rankings: rows, sources: { rankings: Boolean(rankingFile), graph: Boolean(graphFile) } };
}

const ALIAS_GROUPS = [
  ["메가커피", "메가엠지씨커피", "메가mgc커피", "megamgccoffee"],
  ["투썸", "투썸플레이스", "atwosomeplace"],
  ["이디야", "이디야커피", "ediya", "ediyacoffee"],
  ["bbq", "비비큐", "비비큐bbq", "bbq치킨", "bbqchicken"],
  ["bhc", "비에이치씨", "비에이치씨bhc", "bhc치킨"],
  ["컴포즈커피", "컴포즈", "composecoffee", "compose"],
  ["버거킹", "burgerking"],
  ["맘스터치", "momstouch"],
  ["교촌치킨", "교촌", "kyochon"],
  ["빽다방", "paikscoffee", "paikdabang"],
  ["더벤티", "theventi"],
  ["뚜레쥬르", "touslesjours"],
  ["파리바게뜨", "파리바게트", "parisbaguette"],
  ["할리스", "할리스커피", "hollys", "hollyscoffee"],
  ["스타벅스", "starbucks"],
  ["도미노피자", "도미노", "dominos", "dominospizza"],
  ["피자헛", "pizzahut"],
  ["맥도날드", "mcdonalds", "mcdonald"],
  ["파파존스", "papajohns"],
  ["굽네치킨", "굽네", "goobne"],
  ["처갓집양념치킨", "처갓집"],
  ["신전떡볶이", "신전"],
  ["동대문엽기떡볶이", "엽기떡볶이", "엽떡"],
  ["청년다방", "청년다방떡볶이프랜차이즈"],
  ["피자스쿨"],
  ["폴바셋", "paulbassett"],
  ["블루보틀", "bluebottle"],
  ["테라로사", "terarosa"],
  ["이성당"],
  ["성심당"],
  ["삼송빵집"],
  ["노티드", "knotted"],
  ["디저트39", "dessert39"],
  ["텐퍼센트스페셜티커피", "텐퍼센트", "tenpercent"],
  ["샐러디", "salady"],
  ["탕화쿵푸마라탕", "탕화쿵푸"],
  ["가장맛있는족발"],
  ["원할머니보쌈족발", "원할머니"],
  ["60계치킨", "60계"],
  ["롯데리아", "lotteria"],
  ["본죽", "본죽비빔밥", "본죽&비빔밥"],
  ["애슐리퀸즈", "애슐리"],
  ["아웃백", "아웃백스테이크하우스", "아웃백패밀리레스토랑"],
  ["한솥", "한솥도시락"],
  ["빕스", "vips"],
  ["스시로", "sushiro"],
  ["쿠라스시", "kurasushi"],
  ["갓덴스시"],
  ["명륜진사갈비", "명륜진사"],
  ["두찜"],
  ["설빙"],
  ["하삼동커피", "하삼동"],
  ["매머드커피"],
  ["매머드익스프레스", "매머드express"],
  ["노랑통닭"],
  ["네네치킨", "네네"],
  ["페리카나"],
  ["배떡"],
  ["두끼"],
  ["피자알볼로", "알볼로"],
  ["반올림피자", "반올림"],
  ["포케올데이"],
  ["매드포갈릭"],
  ["유가네닭갈비", "유가네"],
];

function loadKey() {
  const raw = fs.readFileSync(".env.local", "utf8");
  const line = raw.split(/\r?\n/).find((row) => row.startsWith("FTC_DATA_API_KEY="));
  return line ? line.slice("FTC_DATA_API_KEY=".length).trim() : "";
}

function coreName(name) {
  return String(name || "")
    .replace(/\([^)]*\)/g, "")
    .replace(/[^0-9A-Za-z가-힣]/g, "")
    .toLowerCase();
}

function aliasKey(name) {
  const core = coreName(name);
  for (const group of ALIAS_GROUPS) {
    if (group.includes(core)) return group[0];
  }
  return core;
}

async function fetchAll(apiPath, year) {
  const key = loadKey();
  const rows = [];
  let page = 1;
  let total = Infinity;
  while (rows.length < total) {
    const url = `https://apis.data.go.kr/1130000/${apiPath}?serviceKey=${key}&pageNo=${page}&numOfRows=${PAGE_SIZE}&resultType=json&yr=${year}`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    const json = await res.json();
    if (json.resultCode && json.resultCode !== "00") {
      throw new Error(`FTC_HTTP_${json.resultCode}`);
    }
    const items = Array.isArray(json.items) ? json.items : [];
    total = Number(json.totalCount || 0);
    rows.push(...items);
    if (!items.length) break;
    page += 1;
    if (page > 40) break;
  }
  return { total, rows };
}

function indexByAlias(rows) {
  const map = new Map();
  for (const row of rows) {
    const key = aliasKey(row.brandNm);
    if (!key) continue;
    const list = map.get(key) || [];
    list.push(row);
    map.set(key, list);
  }
  return map;
}

function pickUnique(list) {
  if (!list || list.length === 0) return { row: null, reason: "none" };
  if (list.length === 1) return { row: list[0], reason: "unique" };
  const cores = new Set(list.map((row) => coreName(row.brandNm)));
  if (cores.size === 1) {
    const ranked = [...list].sort((a, b) => Number(b.frcsCnt || 0) - Number(a.frcsCnt || 0));
    return { row: ranked[0], reason: "same-core" };
  }
  return { row: null, reason: "ambiguous" };
}

function readRankings(file) {
  const json = JSON.parse(fs.readFileSync(file, "utf8"));
  return {
    weekStart: json.body.week_start || json.weekStart,
    category: json.body.category,
    rankings: json.body.rankings || [],
  };
}

function skipLocationName(name) {
  return /(점|호텔|hotel|palace|four seasons|marriott|westin|intercontinental)/i.test(String(name || ""));
}

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

async function collectYear(year) {
  const [frcs, fntn] = await Promise.all([fetchAll(FRCS_PATH, year), fetchAll(FNTN_PATH, year)]);
  return { year, frcs, fntn };
}

const key = loadKey();
if (!key) {
  console.log(JSON.stringify({ error: "MISSING_FTC_KEY" }));
  process.exit(1);
}

let collected = await collectYear(2025);
if (!collected.frcs.rows.length || !collected.fntn.rows.length) {
  collected = await collectYear(2024);
}

const frcsIndex = indexByAlias(collected.frcs.rows);
const fntnIndex = indexByAlias(collected.fntn.rows);
const brands = [];
const unmatched = [];
const ambiguous = [];

const skippedCategories = [];
const usedSources = {};

for (const categoryKey of CATEGORY_KEYS) {
  const pack = readBrandPack(categoryKey);
  if (!pack || !pack.rankings.length) {
    skippedCategories.push(categoryKey);
    continue;
  }
  usedSources[categoryKey] = pack.sources;
  for (const rank of pack.rankings) {
    if (skipLocationName(rank.name)) {
      unmatched.push({ categoryKey, genrankName: rank.name, reason: "location-or-hotel" });
      continue;
    }
    const keyName = aliasKey(rank.name);
    const frcsPick = pickUnique(frcsIndex.get(keyName));
    const fntnPick = pickUnique(fntnIndex.get(keyName));
    if (frcsPick.reason === "ambiguous" || fntnPick.reason === "ambiguous") {
      ambiguous.push({ categoryKey, genrankName: rank.name, keyName });
      continue;
    }
    if (!frcsPick.row || !fntnPick.row) {
      unmatched.push({ categoryKey, genrankName: rank.name, frcs: Boolean(frcsPick.row), fntn: Boolean(fntnPick.row) });
      continue;
    }
    if (coreName(frcsPick.row.corpNm) !== coreName(fntnPick.row.corpNm) && aliasKey(frcsPick.row.brandNm) !== aliasKey(fntnPick.row.brandNm)) {
      unmatched.push({ categoryKey, genrankName: rank.name, reason: "corp-mismatch" });
      continue;
    }
    brands.push({
      genrankId: rank.id,
      genrankSlug: rank.slug,
      genrankName: rank.name,
      genrankRank: rank.rank,
      categoryKey,
      categoryName: pack.category.name_ko || pack.category.name_en,
      weekStart: pack.weekStart,
      ftcBrandName: frcsPick.row.brandNm,
      corpName: frcsPick.row.corpNm,
      industryLarge: frcsPick.row.indutyLclasNm,
      industryMid: frcsPick.row.indutyMlsfcNm,
      year: collected.year,
      stores: {
        franchiseCount: num(frcsPick.row.frcsCnt),
        newStores: num(frcsPick.row.newFrcsRgsCnt),
        contractEnded: num(frcsPick.row.ctrtEndCnt),
        contractCancelled: num(frcsPick.row.ctrtCncltnCnt),
        nameChanged: num(frcsPick.row.nmChgCnt),
        avgSalesThousand: num(frcsPick.row.avrgSlsAmt),
        areaAvgSalesThousand: num(frcsPick.row.arUnitAvrgSlsAmt),
      },
      startup: {
        franchiseFeeThousand: num(fntnPick.row.jngBzmnJngAmt),
        educationFeeThousand: num(fntnPick.row.jngBzmnEduAmt),
        depositThousand: num(fntnPick.row.jngBzmnAssrncAmt),
        otherFeeThousand: num(fntnPick.row.jngBzmnEtcAmt),
        totalThousand: num(fntnPick.row.smtnAmt),
      },
    });
  }
}

const seen = new Set();
const deduped = [];
for (const brand of brands.sort((a, b) => a.categoryKey.localeCompare(b.categoryKey) || a.genrankRank - b.genrankRank)) {
  const stamp = `${brand.categoryKey}:${aliasKey(brand.genrankName)}`;
  if (seen.has(stamp)) continue;
  seen.add(stamp);
  deduped.push(brand);
}

const out = {
  meta: {
    year: collected.year,
    collectedAt: new Date().toISOString(),
    unit: "천원",
    genrankWeekStart: "2026-12-27",
    sources: {
      franchiseStores: SOURCE_FRCS,
      startupCosts: SOURCE_FNTN,
      ftcViewer: "https://franchise.ftc.go.kr",
      genrank: "https://www.genrank.com",
    },
    endpoints: {
      franchiseStores: `https://apis.data.go.kr/1130000/${FRCS_PATH}`,
      startupCosts: `https://apis.data.go.kr/1130000/${FNTN_PATH}`,
    },
    counts: {
      ftcStoreRows: collected.frcs.rows.length,
      ftcStartupRows: collected.fntn.rows.length,
      matched: deduped.length,
      unmatched: unmatched.length,
      ambiguous: ambiguous.length,
    },
    cacheSources: usedSources,
    skippedCategories,
  },
  brands: deduped,
};

fs.mkdirSync("data", { recursive: true });
fs.writeFileSync(path.join("data", "ftc-franchises.json"), JSON.stringify(out, null, 2));
console.log(
  JSON.stringify(
    {
      year: collected.year,
      matched: deduped.length,
      unmatched: unmatched.map((item) => `${item.categoryKey}:${item.genrankName}`),
      skippedCategories,
      cacheSources: usedSources,
      ambiguous,
      brands: deduped.map((item) => `${item.categoryKey} ${item.genrankRank} ${item.genrankName} => ${item.ftcBrandName} / 창업 ${item.startup.totalThousand}천원 / 매출 ${item.stores.avgSalesThousand}천원 / 가맹 ${item.stores.franchiseCount}`),
    },
    null,
    2,
  ),
);
