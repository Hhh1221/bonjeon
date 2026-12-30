import { ClawMachine } from "@/components/ClawMachine";
import { HomeReviewSections } from "@/components/HomeReviewSections";
import { RetryButton } from "@/components/RetryButton";
import { UiText } from "@/components/UiText";
import { ftcGenrankIds, loadBonjeon } from "@/lib/bonjeon";
import { brandKey, loadCapsuleDetails, loadCatalog, loadMachine } from "@/lib/machine";
import { machinePath } from "@/lib/urls";
import Link from "next/link";

export async function MachineScreen({ categoryKey, week }: { categoryKey: string; week?: string }) {
  const [loaded, catalog] = await Promise.all([loadMachine(categoryKey, week), loadCatalog()]);
  if (!loaded.ok || loaded.data.dolls.length === 0) {
    const empty = !loaded.ok && loaded.code === "EMPTY_RANKINGS";
    const noDolls = loaded.ok && loaded.data.dolls.length === 0;
    return (
      <main className="arcade">
        <section className="error-card">
          <h1>
            <UiText k="boothMachine" />
          </h1>
          <p>
            {empty || noDolls ? (
              "이 카테고리는 이번 주 측정 기록이 비어 있습니다. 다른 카테고리를 골라 주세요."
            ) : (
              <UiText k={!loaded.ok && loaded.code === "EMPTY_RANKINGS" ? "machineEmpty" : "machineMissing"} />
            )}
          </p>
          {!loaded.ok && loaded.retryAfterSeconds ? (
            <p>
              <UiText k="retryAfter" vars={{ seconds: loaded.retryAfterSeconds }} />
            </p>
          ) : null}
          <RetryButton />
          <p>
            <Link href={machinePath("places-cafes")}>카페 기계</Link>
            {" · "}
            <Link href={machinePath("services-restaurant-brands")}>외식 기계</Link>
            {" · "}
            <Link href={machinePath("places-dining")}>식당 기계</Link>
          </p>
          <p>
            <UiText k="sourceLine" />
          </p>
        </section>
      </main>
    );
  }

  const [detailsResult, bonjeon] = await Promise.all([
    loadCapsuleDetails(categoryKey, loaded.data.weekStart),
    loadBonjeon(),
  ]);
  const details = detailsResult.ok
    ? detailsResult.data
    : {
        citations: loaded.data.citations,
        dolls: loaded.data.dolls.map((doll) => ({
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
  const pack = "categories" in bonjeon ? bonjeon.categories.find((item) => item.key === categoryKey) || null : null;
  const brands = pack?.brands || [];
  const left = brands.find((brand) => brandKey(brand.name) === "컴포즈커피") || brands[0] || null;
  const right = brands.find((brand) => brandKey(brand.name) === "메가커피") || brands.find((brand) => brand.id !== left?.id) || null;

  return (
    <main>
      <ClawMachine
        {...loaded.data}
        citations={details.citations.length ? details.citations : loaded.data.citations}
        catalog={catalog}
        initialDetails={details}
        bonjeonIds={ftcGenrankIds()}
      />
      <HomeReviewSections
        categoryName={loaded.data.categoryName}
        weekLabel={`${loaded.data.editionLabel} 에디션`}
        categoryUrl={loaded.data.genrankCategoryUrl}
        dolls={loaded.data.dolls}
        details={details.dolls}
        brands={brands}
        left={left}
        right={right}
      />
    </main>
  );
}
