import type { Metadata } from "next";
import Link from "next/link";
import { ClawBooth } from "@/components/ClawBooth";
import { DataStatusNotice } from "@/components/DataStatusNotice";
import { HomeReviewSections } from "@/components/HomeReviewSections";
import { UiText } from "@/components/UiText";
import { BONJEON_CATEGORIES, ftcGenrankIds, loadBonjeonBrands } from "@/lib/bonjeon";
import { DEFAULT_CATEGORY } from "@/lib/categories";
import { CLAW_LOCAL_DEFAULT, loadClawLocal } from "@/lib/clawLocal";
import { brandKey, loadCapsuleDetails, loadCatalog, loadMachine, type CapsuleDetailPayload, type MachinePayload } from "@/lib/machine";
import { machinePath } from "@/lib/urls";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "랭크빌리지 · 순위뽑기",
  description:
    "GenRank.com 카페 언급 기록으로 움직이는 순위뽑기입니다. AI 언급이 많을수록 캡슐이 무거워지고, 작은 캡슐이 희귀템입니다. 출처: GenRank.com",
  path: "/claw",
  imagePath: "/claw/opengraph-image",
});

function detailsFromMachine(data: MachinePayload): CapsuleDetailPayload {
  return {
    citations: data.citations,
    dolls: data.dolls.map((doll) => ({
      id: doll.id,
      partners: doll.partners,
      sources: doll.sources,
      aiTotal: doll.aiTotal,
      aiMentioned: doll.aiMentioned,
      stamp: doll.stamp,
      rarity: doll.rarity,
      blindSpot: doll.blindSpot,
      blindLine: doll.blindLine,
    })),
  };
}

export default async function ClawPage() {
  const [loaded, catalog, local] = await Promise.all([
    loadMachine(DEFAULT_CATEGORY),
    loadCatalog(true),
    loadClawLocal(CLAW_LOCAL_DEFAULT),
  ]);
  if (!loaded.ok || loaded.data.dolls.length === 0) {
    const empty = !loaded.ok && loaded.code === "EMPTY_RANKINGS";
    const noDolls = loaded.ok && loaded.data.dolls.length === 0;
    return (
      <main className="arcade">
        <section className="error-card">
          <h1>
            <UiText k="boothMachine" />
          </h1>
          {empty || noDolls ? (
            <DataStatusNotice status="empty" message="">
              <Link className="soft-btn" href={machinePath("places-cafes")}>
                <UiText k="machineCafe" />
              </Link>
              <Link className="soft-btn" href={machinePath("services-restaurant-brands")}>
                <UiText k="machineRestaurants" />
              </Link>
              <Link className="soft-btn" href={machinePath("places-dining")}>
                <UiText k="machineDining" />
              </Link>
            </DataStatusNotice>
          ) : (
            <DataStatusNotice status="error" message={!loaded.ok ? loaded.message : undefined} />
          )}
          <p>
            <UiText k="sourceLine" />
          </p>
        </section>
      </main>
    );
  }

  const [detailsResult, brands] = await Promise.all([
    loadCapsuleDetails(loaded.data.categoryKey, loaded.data.weekStart).catch(() => null),
    loadBonjeonBrands([loaded.data.categoryKey], loaded.data.weekStart).catch(() => []),
  ]);
  const details = detailsResult && detailsResult.ok ? detailsResult.data : detailsFromMachine(loaded.data);
  const left = brands.find((brand) => brandKey(brand.name) === "컴포즈커피") || brands[0] || null;
  const right = brands.find((brand) => brandKey(brand.name) === "메가커피") || brands.find((brand) => brand.id !== left?.id) || null;

  return (
    <main>
      <ClawBooth
        {...loaded.data}
        citations={details.citations.length ? details.citations : loaded.data.citations}
        catalog={catalog}
        initialDetails={details}
        bonjeonIds={ftcGenrankIds()}
        localInitial={local}
      />
      <HomeReviewSections
        categoryKey={loaded.data.categoryKey}
        categoryName={loaded.data.categoryName}
        weekStart={loaded.data.weekStart}
        weekLabel={loaded.data.editionLabel}
        categoryUrl={loaded.data.genrankCategoryUrl}
        dolls={loaded.data.dolls}
        details={details.dolls}
        brands={brands}
        left={left}
        right={right}
        hasFtcCategory={BONJEON_CATEGORIES.some((item) => item.key === loaded.data.categoryKey)}
      />
    </main>
  );
}
