"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { copyText } from "@/components/CopyQuestionsButton";
import { GenrankOut } from "@/components/GenrankOut";
import { leafLabel } from "@/lib/leafLabels";
import type { LocalBiasPayload, LocalRegionOption } from "@/lib/localBias";
import { bonjeonPath } from "@/lib/urls";

const PIN_KEY = "rankvillage:local-pin:v1";
const SHOPS_KEY = "rankvillage:local-shops:v1";
const TIMEOUT_MS = 10_000;

const QUICK = [
  { slug: "seoul-gangnam", label: "서울 강남" },
  { slug: "busan-seomyeon", label: "부산 서면" },
  { slug: "daegu", label: "대구" },
  { slug: "jeju", label: "제주" },
];

interface PinState {
  region: string;
  leaf: string;
}

interface ShopMemory {
  region: string;
  leaf: string;
  weekStart: string;
  names: string[];
}

function readJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode */
  }
}

export function LocalBiasBoard({
  regions,
  initial,
  initialNote,
}: {
  regions: LocalRegionOption[];
  initial: LocalBiasPayload | null;
  initialNote: string;
}) {
  const [region, setRegion] = useState(initial?.regionSlug || "seoul-gangnam");
  const [leaf, setLeaf] = useState(initial?.leaf || "places-cafes");
  const [data, setData] = useState(initial);
  const [note, setNote] = useState(initialNote);
  const [pending, setPending] = useState(false);
  const [pin, setPin] = useState<PinState | null>(null);
  const [shopMemory, setShopMemory] = useState<ShopMemory | null>(null);
  const [copied, setCopied] = useState(false);

  const current = regions.find((item) => item.slug === region) || regions[0];
  const sidoSlug = current?.level === "sido" ? current.slug : current?.parentSlug || "";
  const leaves = (current?.leaves || []).filter((item) => item.published);
  const sido = regions.filter((item) => item.level === "sido");
  const regionChoices = regions.filter((item) => item.slug === sidoSlug || item.parentSlug === sidoSlug);

  function firstPublishedLeaf(item: LocalRegionOption | undefined, preferred: string) {
    if (item?.leaves.some((leafItem) => leafItem.key === preferred && leafItem.published)) return preferred;
    return item?.leaves.find((leafItem) => leafItem.published)?.key || preferred;
  }

  function chooseSido(nextSido: string) {
    const next = regions.find((item) => item.slug === nextSido);
    if (next?.leaves.some((item) => item.published)) {
      void load(nextSido, firstPublishedLeaf(next, leaf));
      return;
    }
    const child =
      regions.find((item) => item.parentSlug === nextSido && item.leaves.some((leafItem) => leafItem.key === leaf && leafItem.published)) ||
      regions.find((item) => item.parentSlug === nextSido && item.leaves.some((leafItem) => leafItem.published));
    if (child) {
      void load(child.slug, firstPublishedLeaf(child, leaf));
      return;
    }
    void load(nextSido, leaf);
  }

  useEffect(() => {
    setPin(readJson<PinState>(PIN_KEY));
    setShopMemory(readJson<ShopMemory>(SHOPS_KEY));
  }, []);

  async function load(nextRegion: string, nextLeaf: string) {
    setRegion(nextRegion);
    setLeaf(nextLeaf);
    setPending(true);
    setNote("");
    setCopied(false);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(`/api/local-bias?region=${encodeURIComponent(nextRegion)}&leaf=${encodeURIComponent(nextLeaf)}`, {
        signal: controller.signal,
      });
      const body = (await response.json()) as { ok: true; data: LocalBiasPayload } | { ok: false; message?: string };
      if (body.ok) setData(body.data);
      else {
        setData(null);
        setNote(body.message || "이 동네 기록을 받지 못했습니다.");
      }
    } catch {
      setData(null);
      setNote("이 동네 기록을 받지 못했습니다. 다른 지역을 골라 다시 열어 주세요.");
    } finally {
      window.clearTimeout(timer);
      setPending(false);
    }
  }

  function chooseRegion(next: string, nextLeaf = leaf) {
    const found = regions.find((item) => item.slug === next);
    void load(next, firstPublishedLeaf(found, nextLeaf));
  }

  function savePin() {
    const next = { region, leaf };
    writeJson(PIN_KEY, next);
    setPin(next);
    if (data) {
      const memory = { region: data.regionSlug, leaf: data.leaf, weekStart: data.weekStart, names: data.shops.map((shop) => shop.name) };
      writeJson(SHOPS_KEY, memory);
      setShopMemory(memory);
    }
  }

  const change = useMemo(() => {
    if (!data || !shopMemory || shopMemory.region !== data.regionSlug || shopMemory.leaf !== data.leaf) return null;
    if (shopMemory.weekStart === data.weekStart) return null;
    const before = new Set(shopMemory.names);
    const now = new Set(data.shops.map((shop) => shop.name));
    return {
      entered: data.shops.filter((shop) => !before.has(shop.name)).map((shop) => shop.name),
      left: shopMemory.names.filter((name) => !now.has(name)),
    };
  }, [data, shopMemory]);

  async function copyChecklist() {
    if (!data) return;
    const locals = data.shops.filter((shop) => shop.kind === "local").slice(0, 5).map((shop) => shop.name);
    const tops = data.shops.slice(0, 5).map((shop) => `${shop.name} ${shop.mentions}/${shop.answers}`);
    const domains = [...new Set(data.citations.map((item) => item.domain).filter(Boolean))].slice(0, 5);
    const text = [
      "[이 동네 답사·계약 전 확인표]",
      `${data.regionName} · ${data.leafLabel} · ${data.editionLabel}`,
      `AI가 많이 부른 가게: ${tops.join(", ") || "없음"}`,
      `로컬 후보: ${locals.join(", ") || "이번 기록에는 없음"}`,
      `주요 출처 도메인: ${domains.join(", ") || "없음"}`,
      "현장 확인 질문:",
      "1. AI가 부른 가게가 실제로 그 동네에 있고 지금 영업하는가",
      "2. 인용된 글의 날짜와 메뉴·가격이 현장과 같은가",
      "3. 전국 프랜차이즈와 동네 가게 중 계약 전에 직접 볼 곳은 어디인가",
      "출처: GenRank.com",
    ].join("\n");
    setCopied(await copyText(text));
  }

  return (
    <main className="bonjeon-page rumor-page local-page">
      <h1>AI가 미는 우리 동네 가게</h1>
      <p className="local-lead">전국 84개 지역에서 AI가 어떤 가게를 자주 부르는지, 인용한 글과 함께 보여드려요.</p>

      {pin ? (
        <section className="local-pin">
          <p>
            저장한 동네: {regions.find((item) => item.slug === pin.region)?.name || pin.region} ·{" "}
            {regions.find((item) => item.slug === pin.region)?.leaves.find((item) => item.key === pin.leaf)?.label || leafLabel(pin.leaf)}
          </p>
          <p>매주 일요일 새 에디션이 나오면 저장한 동네의 신규 진입·이탈 가게를 첫 화면에서 바로 비교합니다.</p>
          {pin.region !== region || pin.leaf !== leaf ? (
            <button className="soft-btn" type="button" onClick={() => chooseRegion(pin.region, pin.leaf)}>
              저장한 동네 다시 보기
            </button>
          ) : null}
          {change ? (
            <p>
              새 에디션 비교 · 새로 들어온 가게 {change.entered.length ? change.entered.join(", ") : "없음"} · 빠진 가게{" "}
              {change.left.length ? change.left.join(", ") : "없음"}
            </p>
          ) : null}
        </section>
      ) : (
        <p className="rumor-sub">매주 일요일 새 에디션이 나오면 저장한 동네의 신규 진입·이탈 가게를 첫 화면에서 바로 비교합니다.</p>
      )}

      <div className="local-quick">
        {QUICK.map((item) => (
          <button key={item.slug} className={`rumor-tab${region === item.slug ? " on" : ""}`} type="button" onClick={() => chooseRegion(item.slug)}>
            {item.label}
          </button>
        ))}
      </div>

      <div className="local-picks">
        <label>
          시도
          <select
            value={sidoSlug}
            onChange={(event) => chooseSido(event.target.value)}
          >
            {sido.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          지역
          <select value={region} onChange={(event) => chooseRegion(event.target.value)}>
            {regionChoices.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          업종
          <select value={leaf} onChange={(event) => void load(region, event.target.value)}>
            {(leaves.length ? leaves : [{ key: leaf, label: "동네 업종", published: true }]).map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <button className="soft-btn" type="button" onClick={savePin}>
          내 동네 핀 저장
        </button>
      </div>

      {pending ? <p className="rumor-meta">이 동네 기록을 맞추고 있습니다.</p> : null}

      {note || !data ? (
        <div className="rumor-section empty-note">
          <p>{note || "이 지역·업종에서는 이번 주 AI가 부른 가게 기록이 없습니다."}</p>
          <div className="local-quick">
            {QUICK.map((item) => (
              <button key={`empty-${item.slug}`} className="soft-btn" type="button" onClick={() => chooseRegion(item.slug)}>
                {item.label} 보기
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <section className="home-discovery" aria-label="이번 주 발견">
            <p className="discovery-line">{data.discovery}</p>
            <p className="discovery-note">
              {data.regionName} · {data.leafLabel} · {data.editionLabel}
              <GenrankOut href={data.questionUrl} label={`${data.regionName} ${data.leafLabel} 질문 기록`} />
            </p>
            {data.staleAt ? <p className="stale-line">이전 측정 기록을 보여 줍니다. 잠시 후 다시 열어 주세요.</p> : null}
          </section>

          <section className="rumor-section">
            <h2>이 동네에서 AI가 부른 가게</h2>
            <ol className="local-shops">
              {data.shops.map((shop) => (
                <li key={shop.id}>
                  <p className="rumor-name">
                    <strong>{shop.name}</strong>
                    <span className={`local-badge${shop.kind === "franchise" ? " is-franchise" : ""}`}>
                      {shop.kind === "franchise" ? "전국 프랜차이즈" : "동네 로컬"}
                    </span>
                  </p>
                  <p>
                    {data.regionName} 답변 {shop.answers}개 중 {shop.mentions}회 언급 · {data.editionLabel}
                    <GenrankOut href={shop.genrankUrl} label={`${shop.name} GenRank.com 페이지`} />
                  </p>
                  {shop.ftcId ? (
                    <Link className="soft-btn" href={`${bonjeonPath(shop.ftcId)}#bonjeon-budget`}>
                      창업 본전에서 대조하기 &gt;
                    </Link>
                  ) : null}
                </li>
              ))}
            </ol>
          </section>

          <section className="rumor-section">
            <h2>AI 답변에 인용된 동네 출처 글</h2>
            {data.citations.length ? (
              <ol className="local-cites">
                {data.citations.map((item) => (
                  <li key={`${item.url}-${item.title}`}>
                    <p>
                      {item.title}
                      {item.url ? (
                        <>
                          {" "}
                          <a href={item.url} target="_blank" rel="noopener noreferrer">
                            원문 보기
                          </a>
                        </>
                      ) : null}
                    </p>
                    <p className="rumor-meta">
                      {item.domain} · {item.typeLabel} · {item.count}회 · {data.editionLabel}
                    </p>
                  </li>
                ))}
              </ol>
            ) : (
              <p>이번 주 이 동네 답변에서 확인된 인용 글이 없습니다.</p>
            )}
          </section>

          <div className="next-actions">
            <button className="primary-btn" type="button" onClick={() => void copyChecklist()}>
              {copied ? "확인표를 복사했습니다" : "이 동네 답사·계약 전 확인표 복사"}
            </button>
            <Link className="soft-btn" href="/claw">
              순위뽑기에서 캡슐 뽑아보기 &gt;
            </Link>
            <Link className="soft-btn" href="/bonjeon">
              창업 본전에서 예산 계산하기 &gt;
            </Link>
          </div>
        </>
      )}
    </main>
  );
}
