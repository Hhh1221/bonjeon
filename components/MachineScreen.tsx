import { Suspense } from "react";
import { ClawMachine } from "@/components/ClawMachine";
import { HomeReviewSections } from "@/components/HomeReviewSections";
import { RetryButton } from "@/components/RetryButton";
import { NoteText } from "@/components/NoteText";
import { UiText } from "@/components/UiText";
import { BONJEON_CATEGORIES, ftcGenrankIds, loadBonjeonBrands } from "@/lib/bonjeon";
import { brandKey, loadCapsuleDetails, loadCatalog, loadMachine, within, type CapsuleDetailPayload, type MachinePayload } from "@/lib/machine";
import { machinePath } from "@/lib/urls";
import Link from "next/link";

const EXTRA_LIMIT_MS = 8000;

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

async function loadExtras(data: MachinePayload, limitMs?: number) {
  const detailsWork = loadCapsuleDetails(data.categoryKey, data.weekStart);
  const brandsWork = loadBonjeonBrands([data.categoryKey], data.weekStart);
  const [detailsResult, brands] = await Promise.all([
    limitMs ? within(detailsWork, limitMs) : detailsWork.catch(() => null),
    limitMs ? within(brandsWork, limitMs) : brandsWork.catch(() => null),
  ]);
  return { details: detailsResult?.ok ? detailsResult.data : null, brands: brands || [] };
}

function ReviewSections({ data, extras }: { data: MachinePayload; extras: Awaited<ReturnType<typeof loadExtras>> }) {
  const brands = extras.brands;
  const left = brands.find((brand) => brandKey(brand.name) === "컴포즈커피") || brands[0] || null;
  const right = brands.find((brand) => brandKey(brand.name) === "메가커피") || brands.find((brand) => brand.id !== left?.id) || null;
  return (
    <HomeReviewSections
      categoryKey={data.categoryKey}
      categoryName={data.categoryName}
      weekStart={data.weekStart}
      weekLabel={data.editionLabel}
      categoryUrl={data.genrankCategoryUrl}
      dolls={data.dolls}
      details={(extras.details || detailsFromMachine(data)).dolls}
      brands={brands}
      left={left}
      right={right}
      hasFtcCategory={BONJEON_CATEGORIES.some((item) => item.key === data.categoryKey)}
    />
  );
}

/** 기계가 먼저 열린 뒤 따로 도착한다. 늦거나 실패해도 기계 화면에는 영향이 없다. */
async function StreamedReview({ data }: { data: MachinePayload }) {
  return <ReviewSections data={data} extras={await loadExtras(data, EXTRA_LIMIT_MS)} />;
}

/**
 * 카테고리 이동에서는 기계 데이터만 기다린다.
 * prerendered는 미리 만들어 두는 첫 화면(/)용으로, 첫 HTML에 부가 데이터까지 담는다.
 */
export async function MachineScreen({ categoryKey, week, prerendered = false }: { categoryKey: string; week?: string; prerendered?: boolean }) {
  const [loaded, catalog] = await Promise.all([loadMachine(categoryKey, week), loadCatalog(true)]);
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
              <UiText k="machineEmpty" />
            ) : !loaded.ok && loaded.code !== "NOT_FOUND" ? (
              <NoteText message={loaded.message} />
            ) : (
              <UiText k="machineMissing" />
            )}
          </p>
          {!loaded.ok && loaded.retryAfterSeconds ? (
            <p>
              <UiText k="retryAfter" vars={{ seconds: loaded.retryAfterSeconds }} />
            </p>
          ) : null}
          <div className="next-actions">
            <Link className="primary-btn" href="/claw">
              <UiText k="backMachine" />
            </Link>
            <RetryButton />
          </div>
          <p>
            <Link href={machinePath("places-cafes")}>
              <UiText k="machineCafe" />
            </Link>
            {" · "}
            <Link href={machinePath("services-restaurant-brands")}>
              <UiText k="machineRestaurants" />
            </Link>
            {" · "}
            <Link href={machinePath("places-dining")}>
              <UiText k="machineDining" />
            </Link>
          </p>
          <p>
            <UiText k="sourceLine" />
          </p>
        </section>
      </main>
    );
  }

  const extras = prerendered ? await loadExtras(loaded.data) : null;
  const details = extras ? extras.details || detailsFromMachine(loaded.data) : null;

  return (
    <main>
      <ClawMachine
        {...loaded.data}
        citations={details?.citations.length ? details.citations : loaded.data.citations}
        catalog={catalog}
        initialDetails={details}
        bonjeonIds={ftcGenrankIds()}
      />
      {extras ? (
        <ReviewSections data={loaded.data} extras={extras} />
      ) : (
        <Suspense fallback={null}>
          <StreamedReview data={loaded.data} />
        </Suspense>
      )}
    </main>
  );
}
