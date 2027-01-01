"use client";

import { useState } from "react";
import Link from "next/link";
import { ClawMachine } from "@/components/ClawMachine";
import { DataStatusNotice, useSlowFlag } from "@/components/DataStatusNotice";
import { useLocale } from "@/components/LocaleProvider";
import type { CatalogCategory } from "@/lib/categories";
import type { ClawLocalPack } from "@/lib/clawLocal";
import type { CapsuleDetailPayload, MachineCitation, MachineDoll } from "@/lib/machine";
import { GEO_REGIONS } from "@/lib/regionGeo";

export function ClawBooth({
  categoryKey,
  categoryTab,
  categoryName,
  weekStart,
  dolls,
  citations,
  genrankCategoryUrl,
  genrankWeekUrl,
  staleAt,
  catalog,
  initialDetails,
  bonjeonIds,
  localInitial,
}: {
  categoryKey: string;
  categoryTab: string;
  categoryName: string;
  weekStart: string;
  dolls: MachineDoll[];
  citations: MachineCitation[];
  genrankCategoryUrl: string;
  genrankWeekUrl: string;
  staleAt?: string;
  catalog: CatalogCategory[];
  initialDetails?: CapsuleDetailPayload | null;
  bonjeonIds?: string[];
  localInitial: ClawLocalPack;
}) {
  const { t } = useLocale();
  const [mode, setMode] = useState<"local" | "brand">("local");
  const [local, setLocal] = useState(localInitial);
  const [busy, setBusy] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const slow = useSlowFlag(busy);

  async function changeRegion(regionId: string, force = false) {
    if (!regionId || (!force && regionId === local.regionId)) return;
    setBusy(true);
    setFetchError("");
    try {
      const response = await fetch(`/api/claw-local?region=${encodeURIComponent(regionId)}`);
      const data = (await response.json()) as { ok: boolean; data?: ClawLocalPack; message?: string };
      if (!data.ok || !data.data) {
        setFetchError(data.message || t("clawLocalFail"));
        return;
      }
      setLocal(data.data);
    } catch {
      setFetchError(t("clawLocalFail"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="claw-booth">
      <div className="claw-mode" role="tablist" aria-label={t("clawModeAria")}>
        <button className={mode === "local" ? "on" : ""} type="button" onClick={() => setMode("local")}>
          {t("clawModeLocal")}
        </button>
        <button className={mode === "brand" ? "on" : ""} type="button" onClick={() => setMode("brand")}>
          {t("clawModeBrand")}
        </button>
      </div>
      {mode === "local" ? (
        <div className="claw-local-bar">
          <label>
            {t("clawLocalPick")}
            <select value={local.regionId} onChange={(event) => void changeRegion(event.target.value)}>
              {GEO_REGIONS.map((region) => (
                <option key={region.regionId} value={region.regionId}>
                  {region.sido === region.nameKo ? region.nameKo : `${region.sido} ${region.nameKo}`}
                </option>
              ))}
            </select>
          </label>
          <p className="claw-weather">{local.weatherBadge}</p>
        </div>
      ) : null}
      {slow ? <DataStatusNotice status="slow" /> : null}
      {fetchError ? <DataStatusNotice status="error" message={fetchError} onRetry={() => void changeRegion(local.regionId, true)} /> : null}
      {mode === "local" && local.empty ? (
        <DataStatusNotice status="empty" message={local.message}>
          <button className="soft-btn" type="button" onClick={() => void changeRegion("seoul-gangnam")}>
            {t("clawLocalGangnam")}
          </button>
          <Link className="soft-btn" href="/claw">
            {t("clawModeBrand")}
          </Link>
        </DataStatusNotice>
      ) : null}
      {mode === "local" && !local.empty ? (
        <ClawMachine
          key={local.regionId}
          categoryKey="places-cafes"
          categoryTab="카페"
          categoryName={local.regionName}
          weekStart={local.weekStart || weekStart}
          dolls={local.dolls}
          citations={[]}
          genrankCategoryUrl={local.categoryUrl}
          genrankWeekUrl={local.questionUrl}
          catalog={catalog}
          initialDetails={{ citations: [], dolls: [] }}
          localScene={local}
        />
      ) : null}
      {mode === "brand" ? (
        <ClawMachine
          categoryKey={categoryKey}
          categoryTab={categoryTab}
          categoryName={categoryName}
          weekStart={weekStart}
          dolls={dolls}
          citations={citations}
          genrankCategoryUrl={genrankCategoryUrl}
          genrankWeekUrl={genrankWeekUrl}
          staleAt={staleAt}
          catalog={catalog}
          initialDetails={initialDetails}
          bonjeonIds={bonjeonIds}
        />
      ) : null}
    </div>
  );
}
