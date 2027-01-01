"use client";

import { useState } from "react";
import Link from "next/link";
import { copyText } from "@/components/CopyQuestionsButton";
import { GenrankOut } from "@/components/GenrankOut";
import { useLocale } from "@/components/LocaleProvider";
import { useBoothPick, FTC_TABS } from "@/lib/boothPick";
import { categoryTab, formatEdition } from "@/lib/i18n";
import type { RumorPayload, RumorSources } from "@/lib/rumor";
import { noteText, rumorKindLabel, uiCategoryName } from "@/lib/uiCopy";

const DEFAULT_KEY = "places-cafes";

const CHECKS = [
  { id: "blog", question: "rumorBlogQ", missing: "rumorBlogMiss", todo: ["rumorBlogTodo1", "rumorBlogTodo2"] },
  { id: "place", question: "rumorPlaceQ", missing: "rumorPlaceMiss", todo: ["rumorPlaceTodo1", "rumorPlaceTodo2"] },
  { id: "outside", question: "rumorOutQ", missing: "rumorOutMiss", todo: ["rumorOutTodo1", "rumorOutTodo2"] },
] as const;

type CheckId = (typeof CHECKS)[number]["id"];

function citedLine(id: CheckId, sources: RumorSources, t: (key: "rumorCitedBlog" | "rumorCitedPlace" | "rumorCitedOut", vars?: Record<string, string | number>) => string) {
  const count = (kind: string) => sources.kinds.find((item) => item.kind === kind)?.count || 0;
  if (id === "blog") return t("rumorCitedBlog", { n: count("blog") });
  if (id === "place") return t("rumorCitedPlace", { n: sources.directoryCount });
  return t("rumorCitedOut", { n: count("community") + count("social") + count("media") });
}

export function RumorBoard({
  initial,
  initialNote,
  categories,
}: {
  initial: RumorPayload | null;
  initialNote: string;
  categories: Array<{ key: string; name: string }>;
}) {
  const { locale, t } = useLocale();
  const incomplete = !initial || !initial.sources;
  const { data, pendingKey, failedKey, note, load, shownKey } = useBoothPick("/api/rumor", initial, initialNote, DEFAULT_KEY, incomplete);
  const [checked, setChecked] = useState<CheckId[]>([]);
  const [copyState, setCopyState] = useState<"idle" | "done" | "failed">("idle");
  const sources = data?.sources || null;
  const missing = CHECKS.filter((item) => !checked.includes(item.id));
  const listed = missing.length ? missing : CHECKS;
  const shownCategory = data ? uiCategoryName(locale, data.categoryKey, data.categoryName) : "";
  const edition = data ? t("vsEdition", { edition: formatEdition(locale, data.weekStart) }) : "";

  function toggle(id: CheckId) {
    setChecked((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
    setCopyState("idle");
  }

  async function copyChecklist() {
    const lines = [
      t("rumorCopyTitle"),
      ...listed.flatMap((item) => ["", t(item.missing), ...item.todo.map((todo) => `□ ${t(todo)}`)]),
    ];
    if (data && sources) {
      const top = sources.domains.slice(0, 3).map((item) => `${item.domain} ${item.count}`);
      lines.push("", t("rumorCopyTop", { category: shownCategory, edition, list: top.join(", ") }), `출처: GenRank.com ${data.categoryUrl}`);
    }
    setCopyState((await copyText(lines.join("\n"))) ? "done" : "failed");
  }

  return (
    <main className="bonjeon-page rumor-page">
      <h1>{t("rumorTitle")}</h1>
      <div className="rumor-picker">
        <div className="rumor-tabs">
          {FTC_TABS.map((item) => (
            <button
              key={item.key}
              className={`rumor-tab${shownKey === item.key ? " on" : ""}`}
              type="button"
              aria-pressed={shownKey === item.key}
              onClick={() => void load(item.key)}
            >
              {categoryTab(locale, item.key, item.name)}
            </button>
          ))}
        </div>
        <label>
          {t("gapAll")}
          <select value={shownKey} onChange={(event) => void load(event.target.value)}>
            {categories.map((item) => (
              <option key={item.key} value={item.key}>
                {uiCategoryName(locale, item.key, item.name)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {note ? (
        <div className="rumor-section empty-note" role="status">
          <p>
            {noteText(locale, note)}
            {data ? ` ${t("gapKeep", { name: shownCategory })}` : ""}
          </p>
          <button className="soft-btn" type="button" onClick={() => void load(failedKey || DEFAULT_KEY)}>
            {t("retry")}
          </button>
        </div>
      ) : null}

      {data ? (
        <div className={`rumor-data${pendingKey ? " is-pending" : ""}`} aria-busy={pendingKey != null}>
          <section className="rumor-section">
            <h2>{t("rumorSourcesTitle")}</h2>
            {data.staleAt ? <p className="rumor-meta">{t("gapStale")}</p> : null}
            {sources ? (
              <>
                <p className="rumor-fact">{t("rumorFact", { pct: sources.blogCommunityPercent })}</p>
                <ul className="rumor-bars">
                  {sources.kinds.map((item) => (
                    <li key={item.kind}>
                      <span>{rumorKindLabel(locale, item.kind, item.label)}</span>
                      <span className="rumor-bar" aria-hidden="true">
                        <i style={{ width: `${item.percent}%` }} />
                      </span>
                      <b>{t("rumorKindCount", { count: item.count, pct: item.percent })}</b>
                    </li>
                  ))}
                </ul>
                <h3>{t("rumorTopDomains")}</h3>
                <ol className="rumor-domains">
                  {sources.domains.map((item) => (
                    <li key={item.domain}>
                      {item.url ? (
                        <a href={item.url} target="_blank" rel="noopener noreferrer" aria-label={t("rumorOpenCite", { domain: item.domain })}>
                          {item.domain}
                        </a>
                      ) : (
                        <span>{item.domain}</span>
                      )}
                      <span>{t("rumorDomainMeta", { label: rumorKindLabel(locale, item.label, item.label), count: item.count })}</span>
                    </li>
                  ))}
                </ol>
                <p className="rumor-meta">
                  {t("rumorMeta", {
                    category: shownCategory,
                    edition,
                    ais: sources.aiCount,
                    answers: sources.answerCount,
                    domains: sources.domainCount,
                    total: sources.total,
                  })}
                  <GenrankOut href={data.categoryUrl} label={t("ariaCategory", { name: shownCategory })} />
                </p>
              </>
            ) : (
              <div className="empty-note">
                <p>{t("rumorEmptySources")}</p>
                <button className="soft-btn" type="button" onClick={() => void load(data.categoryKey)}>
                  {t("retry")}
                </button>
              </div>
            )}
          </section>
        </div>
      ) : null}

      <section className="rumor-section">
        <h2>{t("rumorCheckTitle")}</h2>
        <p className="rumor-sub">{t("rumorCheckLead")}</p>
        <div className="rumor-checks">
          {CHECKS.map((item) => (
            <label key={item.id} className="rumor-check">
              <input type="checkbox" checked={checked.includes(item.id)} onChange={() => toggle(item.id)} />
              <span className="rumor-switch" aria-hidden="true" />
              <span>
                {t(item.question)}
                {data && sources ? (
                  <small>
                    {t("rumorWeekCite", { category: shownCategory, line: citedLine(item.id, sources, t) })}
                  </small>
                ) : null}
              </span>
            </label>
          ))}
        </div>
        <div className="rumor-result">
          <p role="status">
            {missing.length
              ? t("rumorMissing", { n: missing.length, list: missing.map((item) => t(item.missing)).join(", ") })
              : t("rumorAllOn")}
          </p>
          <ul>
            {listed.flatMap((item) => item.todo.map((todo) => <li key={todo}>{t(todo)}</li>))}
          </ul>
          <button className="primary-btn" type="button" onClick={() => void copyChecklist()}>
            {copyState === "done" ? t("rumorCopied") : t("rumorCopy")}
          </button>
          <p className="rumor-meta" role="status">
            {copyState === "failed" ? t("rumorCopyFail") : t("rumorCopyNote")}
          </p>
        </div>
      </section>

      <div className="next-actions">
        <Link className="primary-btn" href="/bonjeon">
          {t("rumorGoBonjeon")}
        </Link>
        <Link className="soft-btn" href="/gap">
          {t("rumorGoGap")}
        </Link>
      </div>
    </main>
  );
}
