"use client";

import Link from "next/link";
import { GenrankOut } from "@/components/GenrankOut";
import { useLocale } from "@/components/LocaleProvider";
import { useBoothPick, FTC_TABS } from "@/lib/boothPick";
import type { GapBrand, GapPayload } from "@/lib/gap";
import { categoryTab, formatEdition, formatWon } from "@/lib/i18n";
import { noteText, uiCategoryName } from "@/lib/uiCopy";
import { bonjeonPath } from "@/lib/urls";

const DEFAULT_KEY = "places-cafes";
const percent = (rate: number) => `${(rate * 100).toFixed(1)}%`;

function CardFoot({ brand, edition }: { brand: GapBrand; edition: string }) {
  const { t } = useLocale();
  return (
    <>
      <p className="rumor-meta">
        {t("gapYear", { edition, year: brand.year })}
        <GenrankOut href={brand.genrankUrl} label={t("ariaPage", { name: brand.name })} />
      </p>
      <Link className="soft-btn" href={`${bonjeonPath(brand.id)}#bonjeon-budget`}>
        {t("gapCompareBonjeon")}
      </Link>
    </>
  );
}

function TwistCards({ data }: { data: GapPayload }) {
  const { locale, t } = useLocale();
  if (!data.twist) return null;
  const { shaky, quick, lead, medianExitRate } = data.twist;
  const faster = quick?.months != null && lead.months != null ? Math.round(lead.months) - Math.round(quick.months) : 0;
  const digits = locale === "ko" ? "ko-KR" : "en-US";
  const edition = t("vsEdition", { edition: formatEdition(locale, data.weekStart) });
  return (
    <div className="rumor-cards">
      <article className="rumor-card is-shaky">
        <h3>{t("gapShakyTitle")}</h3>
        <p className="rumor-name">
          <strong>{shaky.name}</strong> {t("aiRankShort", { rank: shaky.rank })}
        </p>
        <dl>
          <div>
            <dt>{t("gapClosed")}</dt>
            <dd>{t("countStores", { n: shaky.closed.toLocaleString(digits) })}</dd>
          </div>
          <div>
            <dt>{t("gapChanged")}</dt>
            <dd>{t("countStores", { n: shaky.nameChanged.toLocaleString(digits) })}</dd>
          </div>
          <div>
            <dt>{t("gapExitRate")}</dt>
            <dd>{percent(shaky.exitRate)}</dd>
          </div>
        </dl>
        <p>
          {shaky.exitRate > medianExitRate
            ? t("gapMedianOver", { stores: shaky.franchiseCount.toLocaleString(digits), median: percent(medianExitRate) })
            : t("gapMedianUnder", { median: percent(medianExitRate) })}
        </p>
        <CardFoot brand={shaky} edition={edition} />
      </article>

      {quick && quick.months != null ? (
        <article className="rumor-card">
          <h3>{t("gapQuickTitle")}</h3>
          <p className="rumor-name">
            <strong>{quick.name}</strong> {t("aiRankShort", { rank: quick.rank })}
          </p>
          <dl>
            <div>
              <dt>{t("gapCost")}</dt>
              <dd>{formatWon(locale, quick.startupThousand * 1000)}</dd>
            </div>
            <div>
              <dt>{t("gapPayback")}</dt>
              <dd>{t("gapAboutMonths", { months: Math.round(quick.months) })}</dd>
            </div>
            <div>
              <dt>{t("gapStores")}</dt>
              <dd>{t("countStores", { n: quick.franchiseCount.toLocaleString(digits) })}</dd>
            </div>
          </dl>
          <p>
            {faster > 0 ? (
              <>
                {t("gapFaster", { rank: lead.rank, name: lead.name, months: faster })}
                <GenrankOut short href={lead.genrankUrl} label={t("ariaPage", { name: lead.name })} />
                {" "}
              </>
            ) : (
              `${t("gapFastest")} `
            )}
            {t("gapMarginNote")}
          </p>
          <CardFoot brand={quick} edition={edition} />
        </article>
      ) : null}
    </div>
  );
}

function GapList({ data }: { data: GapPayload }) {
  const { locale, t } = useLocale();
  const digits = locale === "ko" ? "ko-KR" : "en-US";
  const edition = t("vsEdition", { edition: formatEdition(locale, data.weekStart) });
  if (!data.gaps.length) {
    return <p className="rumor-meta">{t("gapListEmpty")}</p>;
  }
  return (
    <ol className="gap-list">
      {data.gaps.map((item) => (
        <li key={`${item.kind}-${item.brand.id}`} className="gap-item">
          <p className="gap-kind">{item.kind === "exit" ? t("gapKindExit") : t("gapKindPayback")}</p>
          <p className="rumor-name">
            <strong>{item.brand.name}</strong> {t("aiRankShort", { rank: item.brand.rank })}
          </p>
          {item.kind === "exit" ? (
            <p>
              {t("gapExitLine", {
                closed: item.brand.closed.toLocaleString(digits),
                changed: item.brand.nameChanged.toLocaleString(digits),
                rate: percent(item.brand.exitRate),
              })}
            </p>
          ) : (
            <p>
              {t("gapPaybackLine", {
                cost: formatWon(locale, item.brand.startupThousand * 1000),
                months: Math.round(item.brand.months || 0),
              })}
              {item.monthGap ? t("gapFasterLead", { rank: data.twist?.lead.rank || "", months: item.monthGap }) : ""}
            </p>
          )}
          <CardFoot brand={item.brand} edition={edition} />
        </li>
      ))}
    </ol>
  );
}

export function GapBoard({
  initial,
  initialNote,
  categories,
}: {
  initial: GapPayload | null;
  initialNote: string;
  categories: Array<{ key: string; name: string }>;
}) {
  const { locale, t } = useLocale();
  const incomplete = !initial || (initial.hasFtc && !initial.twist);
  const { data, pendingKey, failedKey, note, load, shownKey } = useBoothPick("/api/gap", initial, initialNote, DEFAULT_KEY, incomplete);
  const shownCategory = data ? uiCategoryName(locale, data.categoryKey, data.categoryName) : "";

  return (
    <main className="bonjeon-page rumor-page">
      <h1>{t("gapTitle")}</h1>
      <p className="rumor-sub">{t("gapLead")} 출처: GenRank.com</p>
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
            {t("gapRetry")}
          </button>
        </div>
      ) : null}

      {data ? (
        <div className={`rumor-data${pendingKey ? " is-pending" : ""}`} aria-busy={pendingKey != null}>
          <section className="rumor-section">
            <h2>{t("gapCompareTitle")}</h2>
            <p className="rumor-sub">
              {shownCategory} · {t("vsEdition", { edition: formatEdition(locale, data.weekStart) })}
              <GenrankOut href={data.categoryUrl} label={t("ariaCategory", { name: shownCategory })} />
            </p>
            {data.staleAt ? <p className="rumor-meta">{t("gapStale")}</p> : null}
            {data.twist ? (
              <TwistCards data={data} />
            ) : (
              <div className="empty-note">
                <p>{data.hasFtc ? t("gapNoMatch") : t("gapNoFtc")}</p>
                <button className="soft-btn" type="button" onClick={() => void load(data.hasFtc ? data.categoryKey : DEFAULT_KEY)}>
                  {data.hasFtc ? t("gapRetry") : t("gapBackCafe")}
                </button>
              </div>
            )}
          </section>

          {data.twist ? (
            <section className="rumor-section">
              <h2>{t("gapTwistTitle")}</h2>
              <p className="rumor-sub">{t("gapTwistLead")}</p>
              <GapList data={data} />
            </section>
          ) : null}
        </div>
      ) : null}
      <Link className="primary-btn" href="/rumor">
        {t("gapSeeSources")}
      </Link>
    </main>
  );
}
