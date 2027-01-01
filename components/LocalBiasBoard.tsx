"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { copyText } from "@/components/CopyQuestionsButton";
import { GenrankOut } from "@/components/GenrankOut";
import { useLocale } from "@/components/LocaleProvider";
import { formatEdition } from "@/lib/i18n";
import type { LocalBiasPayload, LocalRegionOption } from "@/lib/localBias";
import {
  citationTitleText,
  citeKindLabel,
  localDiscoveryText,
  localLeafLabel,
  noteText,
} from "@/lib/uiCopy";
import { bonjeonPath } from "@/lib/urls";

const PIN_KEY = "rankvillage:local-pin:v1";
const SHOPS_KEY = "rankvillage:local-shops:v1";
const TIMEOUT_MS = 10_000;

const QUICK = [
  { slug: "seoul-gangnam", label: "localQuickGangnam" as const },
  { slug: "busan-seomyeon", label: "localQuickSeomyeon" as const },
  { slug: "daegu", label: "localQuickDaegu" as const },
  { slug: "jeju", label: "localQuickJeju" as const },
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
  const { locale, t } = useLocale();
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
  const shownLeaf = localLeafLabel(locale, data?.leaf || leaf, data?.leafLabel);
  const edition = data ? t("vsEdition", { edition: formatEdition(locale, data.weekStart) }) : "";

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
        setNote(body.message || t("localFail"));
      }
    } catch {
      setData(null);
      setNote(t("localFailRetry"));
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
      t("localCopyTitle"),
      `${data.regionName} · ${localLeafLabel(locale, data.leaf, data.leafLabel)} · ${t("vsEdition", { edition: formatEdition(locale, data.weekStart) })}`,
      t("localCopyTops", { list: tops.join(", ") || t("localNone") }),
      t("localCopyLocals", { list: locals.join(", ") || t("localCopyNoLocal") }),
      t("localCopyDomains", { list: domains.join(", ") || t("localNone") }),
      t("localCopyQuestions"),
      t("localCopyQ1"),
      t("localCopyQ2"),
      t("localCopyQ3"),
      "출처: GenRank.com",
    ].join("\n");
    setCopied(await copyText(text));
  }

  return (
    <main className="bonjeon-page rumor-page local-page">
      <p className="local-kicker">{t("localKicker")}</p>
      <h1>{t("localTitle")}</h1>
      <p className="local-lead">{t("localLead")}</p>

      {pin ? (
        <section className="local-pin">
          <p>
            {t("localPinSaved", {
              region: regions.find((item) => item.slug === pin.region)?.name || pin.region,
              leaf: localLeafLabel(locale, pin.leaf),
            })}
          </p>
          <p>{t("localPinReturn")}</p>
          {pin.region !== region || pin.leaf !== leaf ? (
            <button className="soft-btn" type="button" onClick={() => chooseRegion(pin.region, pin.leaf)}>
              {t("localPinAgain")}
            </button>
          ) : null}
          {change ? (
            <p>
              {t("localChange", {
                entered: change.entered.length ? change.entered.join(", ") : t("localNone"),
                left: change.left.length ? change.left.join(", ") : t("localNone"),
              })}
            </p>
          ) : null}
        </section>
      ) : (
        <p className="rumor-sub">{t("localPinReturn")}</p>
      )}

      <div className="local-quick">
        {QUICK.map((item) => (
          <button key={item.slug} className={`rumor-tab${region === item.slug ? " on" : ""}`} type="button" onClick={() => chooseRegion(item.slug)}>
            {t(item.label)}
          </button>
        ))}
      </div>

      <div className="local-picks">
        <label>
          {t("localSido")}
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
          {t("localRegion")}
          <select value={region} onChange={(event) => chooseRegion(event.target.value)}>
            {regionChoices.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("localLeaf")}
          <select value={leaf} onChange={(event) => void load(region, event.target.value)}>
            {(leaves.length ? leaves : [{ key: leaf, label: t("localUnknownLeaf"), published: true }]).map((item) => (
              <option key={item.key} value={item.key}>
                {localLeafLabel(locale, item.key, item.label)}
              </option>
            ))}
          </select>
        </label>
        <button className="soft-btn" type="button" onClick={savePin}>
          {t("localSavePin")}
        </button>
      </div>

      {pending ? <p className="rumor-meta">{t("localPending")}</p> : null}

      {note || !data ? (
        <div className="rumor-section empty-note">
          <p>{noteText(locale, note) || t("localEmpty")}</p>
          <div className="local-quick">
            {QUICK.map((item) => (
              <button key={`empty-${item.slug}`} className="soft-btn" type="button" onClick={() => chooseRegion(item.slug)}>
                {t("localSeeRegion", { name: t(item.label) })}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <section className="home-discovery" aria-label={t("localDiscoverAria")}>
            <p className="discovery-line">{localDiscoveryText(locale, data)}</p>
            <p className="discovery-note">
              {data.regionName} · {shownLeaf} · {edition}
              <GenrankOut href={data.questionUrl} label={t("localQuestionAria", { region: data.regionName, leaf: shownLeaf })} />
            </p>
            {data.staleAt ? <p className="stale-line">{t("staleMachine")}</p> : null}
          </section>

          <section className="local-todo" aria-labelledby="local-todo-title">
            <h2 id="local-todo-title">{t("localTodoTitle")}</h2>
            <ul className="local-todo-list">
              <li>{t("localCopyQ1")}</li>
              <li>{t("localCopyQ2")}</li>
              <li>{t("localCopyQ3")}</li>
            </ul>
            <div className="next-actions">
              <button className="primary-btn" type="button" onClick={() => void copyChecklist()}>
                {copied ? t("localCopied") : t("localCopy")}
              </button>
              <Link className="soft-btn" href="/claw">
                {t("localGoClaw")}
              </Link>
              <Link className="soft-btn" href="/bonjeon">
                {t("localGoBonjeon")}
              </Link>
            </div>
          </section>

          <section className="rumor-section">
            <h2>{t("localShopsTitle")}</h2>
            <ol className="local-shops">
              {data.shops.map((shop) => (
                <li key={shop.id}>
                  <p className="rumor-name">
                    <strong>{shop.name}</strong>
                    <span className={`local-badge${shop.kind === "franchise" ? " is-franchise" : ""}`}>
                      {shop.kind === "franchise" ? t("localFranchise") : t("localLocal")}
                    </span>
                  </p>
                  <p>
                    {t("localMentions", { region: data.regionName, answers: shop.answers, mentions: shop.mentions, edition })}
                    <GenrankOut href={shop.genrankUrl} label={t("ariaPage", { name: shop.name })} />
                  </p>
                  {shop.ftcId ? (
                    <Link className="soft-btn" href={`${bonjeonPath(shop.ftcId)}#bonjeon-budget`}>
                      {t("localCompareBonjeon")}
                    </Link>
                  ) : null}
                </li>
              ))}
            </ol>
          </section>

          <section className="rumor-section">
            <h2>{t("localCiteTitle")}</h2>
            {data.citations.length ? (
              <ol className="local-cites">
                {data.citations.map((item) => (
                  <li key={`${item.url}-${item.title}`}>
                    <p>
                      {citationTitleText(locale, item.title, item.domain)}
                      {item.url ? (
                        <>
                          {" "}
                          <a href={item.url} target="_blank" rel="noopener noreferrer">
                            {t("localCiteOpen")}
                          </a>
                        </>
                      ) : null}
                    </p>
                    <p className="rumor-meta">
                      {t("localCiteMeta", { domain: item.domain, type: citeKindLabel(locale, item.typeLabel), count: item.count, edition })}
                    </p>
                  </li>
                ))}
              </ol>
            ) : (
              <p>{t("localCiteEmpty")}</p>
            )}
          </section>

        </>
      )}
    </main>
  );
}
