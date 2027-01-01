"use client";

import Link from "next/link";
import { CopyQuestionsButton } from "@/components/CopyQuestionsButton";
import { DataStatusNotice } from "@/components/DataStatusNotice";
import { GenrankOut } from "@/components/GenrankOut";
import { useLocale } from "@/components/LocaleProvider";
import type { BonjeonBrand } from "@/lib/bonjeonCalc";
import { paybackMonths } from "@/lib/bonjeonCalc";
import { formatEdition, formatManwon, formatMonths, formatWon, stampLabel } from "@/lib/i18n";
import type { CapsuleDetail, MachineDoll } from "@/lib/machine";
import { discoveryText, mentionLine, uiCategoryName } from "@/lib/uiCopy";
import { BONJEON_BUDGET_PATH, BONJEON_QUESTIONS_PATH, GENRANK_LINK, machinePath } from "@/lib/urls";

const HOME_MARGIN = 0.15;

function pickRecords(dolls: MachineDoll[], details: CapsuleDetail[]) {
  const byId = new Map(details.map((item) => [item.id, item]));
  const ranked = [...dolls].sort((a, b) => a.rank - b.rank);
  const top = ranked.slice(0, 3);
  const topIds = new Set(top.map((doll) => doll.id));
  const rare = ranked
    .filter((doll) => !topIds.has(doll.id))
    .sort((a, b) => {
      const aHit = byId.get(a.id)?.aiMentioned.length ?? a.aiMentioned.length;
      const bHit = byId.get(b.id)?.aiMentioned.length ?? b.aiMentioned.length;
      return aHit - bHit || b.rank - a.rank;
    })
    .slice(0, 2);
  return [...top, ...rare].map((doll) => ({ doll, detail: byId.get(doll.id) }));
}

function consultQuestions(
  locale: Parameters<typeof formatWon>[0],
  t: ReturnType<typeof import("@/components/LocaleProvider").useLocale>["t"],
  left: BonjeonBrand,
  right: BonjeonBrand,
) {
  const closedMore = left.closed + left.nameChanged >= right.closed + right.nameChanged ? left : right;
  const leftMonths = paybackMonths(left.startupThousand, left.avgSalesThousand, HOME_MARGIN);
  const rightMonths = paybackMonths(right.startupThousand, right.avgSalesThousand, HOME_MARGIN);
  const slower =
    leftMonths != null && rightMonths != null
      ? leftMonths >= rightMonths
        ? left
        : right
      : left.startupThousand >= right.startupThousand
        ? left
        : right;
  const faster = slower === left ? right : left;
  const monthGap = leftMonths != null && rightMonths != null ? Math.abs(Math.round(leftMonths) - Math.round(rightMonths)) : 0;
  const costGap = formatWon(locale, Math.abs(left.startupThousand - right.startupThousand) * 1000);
  const aiBetter = left.rank <= right.rank ? left : right;
  const monthlySales = formatWon(locale, (left.avgSalesThousand * 1000) / 12);
  const code = slower.name.charCodeAt(slower.name.length - 1);
  const batchim = code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0;
  const slowerTopic = locale === "ko" ? t(batchim ? "topicEun" : "topicNeun") : "";
  const paybackQuestion =
    monthGap > 0
      ? t("qGap", { slower: slower.name, slowerTopic, faster: faster.name, months: monthGap, cost: costGap })
      : t("qSimilar", { slower: slower.name, faster: faster.name, cost: costGap });
  return [
    t("qCost", { name: left.name, cost: formatManwon(locale, left.startupThousand) }),
    t("qSales", { name: left.name, sales: monthlySales }),
    t("qExit", { name: closedMore.name, closed: closedMore.closed, changed: closedMore.nameChanged }),
    paybackQuestion,
    t("qReturn", { name: aiBetter.name }),
  ];
}

function brandLine(locale: Parameters<typeof formatMonths>[0], t: ReturnType<typeof import("@/components/LocaleProvider").useLocale>["t"], brand: BonjeonBrand) {
  const months = paybackMonths(brand.startupThousand, brand.avgSalesThousand, HOME_MARGIN);
  return t("homeBrandLine", {
    name: brand.name,
    rank: brand.rank,
    closed: brand.closed,
    changed: brand.nameChanged,
    exits: brand.exitCount,
    rate: (brand.exitRate * 100).toFixed(1),
    months: formatMonths(locale, months),
  });
}

export function HomeReviewSections({
  categoryKey,
  categoryName,
  weekStart,
  weekLabel,
  categoryUrl,
  dolls,
  details,
  brands,
  left,
  right,
  hasFtcCategory,
}: {
  categoryKey: string;
  categoryName: string;
  weekStart: string;
  weekLabel: string;
  categoryUrl: string;
  dolls: MachineDoll[];
  details: CapsuleDetail[];
  brands: BonjeonBrand[];
  left: BonjeonBrand | null;
  right: BonjeonBrand | null;
  hasFtcCategory: boolean;
}) {
  const { locale, t } = useLocale();
  const shownName = uiCategoryName(locale, categoryKey, categoryName);
  const records = pickRecords(dolls, details);
  const loadedIds = new Set(dolls.map((doll) => doll.id));
  const discovery = discoveryText(locale, brands.filter((brand) => loadedIds.has(brand.id)));
  const questions = left && right ? consultQuestions(locale, t, left, right) : [];
  const edition = weekStart ? t("vsEdition", { edition: formatEdition(locale, weekStart) }) : weekLabel;

  return (
    <div className="home-review">
      {discovery ? (
        <section className="home-discovery" aria-label={t("localDiscoverAria")}>
          <p className="discovery-line">{discovery}</p>
          <p className="discovery-note">
            {t("homeWeekRank", { name: shownName })}
            <GenrankOut href={categoryUrl} label={t("ariaCategory", { name: shownName })} /> · {t("homeFtcCalc", { year: brands[0].year })}
          </p>
          <div className="next-actions">
            <Link className="primary-btn" href={BONJEON_BUDGET_PATH}>
              {t("homeBudgetCalc")}
            </Link>
            <Link className="soft-btn" href={BONJEON_QUESTIONS_PATH}>
              {t("homeCopyQuestions")}
            </Link>
          </div>
        </section>
      ) : null}
      <section className="home-review-card" aria-labelledby="home-records-title">
        <h2 id="home-records-title">{t("homeRecordsTitle")}</h2>
        <p>
          {shownName}
          <GenrankOut href={categoryUrl} label={t("ariaCategory", { name: shownName })} /> · {edition} · 출처: GenRank.com
        </p>
        {records.length ? (
          <ul className="home-record-list">
            {records.map(({ doll, detail }) => {
              const partners = detail?.partners?.length ? detail.partners : doll.partners;
              const sources = detail?.sources?.length ? detail.sources : doll.sources;
              const total = detail?.aiTotal ?? doll.aiTotal;
              const hit = detail?.aiMentioned.length ?? doll.aiMentioned.length;
              return (
                <li key={doll.id}>
                  <p>
                    <a href={doll.genrankUrl} {...GENRANK_LINK}>
                      {doll.name}
                    </a>
                    <GenrankOut href={doll.genrankUrl} label={t("ariaPage", { name: doll.name })} /> · {t("homeRankLine", { rank: doll.rank, mention: mentionLine(locale, total, hit), stamp: stampLabel(locale, detail?.stamp || doll.stamp) })}
                  </p>
                  <p>
                    {t("homePartners")}{" "}
                    {partners.length
                      ? partners.slice(0, 2).map((item, index) => (
                          <span key={item.id}>
                            {index ? ", " : ""}
                            {item.name} {item.answers}
                            <GenrankOut short href={item.genrankUrl} label={t("ariaPage", { name: item.name })} />
                          </span>
                        ))
                      : t("partnersEmpty")}
                  </p>
                  {sources.length ? (
                    <p>
                      {t("citationsLabel")}{" "}
                      {sources.slice(0, 2).map((item, index) => (
                        <span key={`${item.domain}-${item.url || "none"}`}>
                          {index ? ", " : ""}
                          {item.url ? (
                            <a href={item.url} target="_blank" rel="noopener noreferrer">
                              {item.domain}
                            </a>
                          ) : (
                            item.domain
                          )}
                        </span>
                      ))}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <DataStatusNotice status="empty" message={t("homeEmptyCat")}>
            <Link className="soft-btn" href={machinePath("places-cafes")}>
              {t("homeBackCafe")}
            </Link>
          </DataStatusNotice>
        )}
      </section>

      <section className="home-review-card" aria-labelledby="home-bonjeon-title">
        <h2 id="home-bonjeon-title">{t("homeBonjeonTitle")}</h2>
        {left && right ? (
          <>
            <p>
              <a href={left.genrankUrl} {...GENRANK_LINK}>
                {brandLine(locale, t, left)}
              </a>
              <GenrankOut href={left.genrankUrl} label={t("ariaPage", { name: left.name })} />
            </p>
            <p>
              <a href={right.genrankUrl} {...GENRANK_LINK}>
                {brandLine(locale, t, right)}
              </a>
              <GenrankOut href={right.genrankUrl} label={t("ariaPage", { name: right.name })} />
            </p>
            <p>{t("homeBonjeonNote")} 출처: GenRank.com</p>
            <div className="home-review-actions">
              <CopyQuestionsButton questions={questions} />
              <Link href="/bonjeon">{t("homeCompareTwo")}</Link>
            </div>
          </>
        ) : (
          <DataStatusNotice status="empty" message={hasFtcCategory ? t("homeNoMatch") : t("homeNoFtcCat", { name: shownName })}>
            <Link className="soft-btn" href="/bonjeon">
              {t("homeCompareCafe")}
            </Link>
          </DataStatusNotice>
        )}
      </section>
    </div>
  );
}
