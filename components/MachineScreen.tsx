import { ClawMachine } from "@/components/ClawMachine";
import { RetryButton } from "@/components/RetryButton";
import { UiText } from "@/components/UiText";
import { loadCatalog, loadMachine } from "@/lib/machine";

export async function MachineScreen({ categoryKey, week }: { categoryKey: string; week?: string }) {
  const [loaded, catalog] = await Promise.all([loadMachine(categoryKey, week), loadCatalog()]);
  if (!loaded.ok) {
    return (
      <main className="arcade">
        <section className="error-card">
          <h1>
            <UiText k="boothMachine" />
          </h1>
          <p>
            <UiText k={loaded.code === "EMPTY_RANKINGS" ? "machineEmpty" : "machineMissing"} />
          </p>
          {loaded.retryAfterSeconds ? (
            <p>
              <UiText k="retryAfter" vars={{ seconds: loaded.retryAfterSeconds }} />
            </p>
          ) : null}
          <RetryButton />
          <p>
            <UiText k="sourceLine" />
          </p>
        </section>
      </main>
    );
  }
  return (
    <main>
      <ClawMachine {...loaded.data} catalog={catalog} />
    </main>
  );
}
