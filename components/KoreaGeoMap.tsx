import type { ReactNode } from "react";
import { KOREA_PROVINCES, KOREA_REGION_LABELS } from "@/lib/koreaMap";

export function KoreaGeoMap({
  ariaLabel,
  children,
}: {
  ariaLabel: string;
  children: ReactNode;
}) {
  return (
    <svg className="geo-map" viewBox="0 0 300 380" role="img" aria-label={ariaLabel}>
      <defs>
        <linearGradient id="geo-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d7eef8" />
          <stop offset="100%" stopColor="#b9d8ea" />
        </linearGradient>
      </defs>
      <rect className="geo-sea" x="0" y="0" width="300" height="380" rx="16" fill="url(#geo-sea)" />
      <path className="geo-wave" d="M18 52c18 6 28-6 46 0s28-6 46 0 28-6 46 0 28-6 46 0 28-6 46 0" />
      <path className="geo-wave" d="M14 342c20 7 30-7 50 0s30-7 50 0 30-7 50 0 30-7 50 0 30-7 46 0" />
      {KOREA_PROVINCES.map((zone) => (
        <path key={zone.id} className="geo-land" d={zone.d} fill={zone.fill} />
      ))}
      {KOREA_REGION_LABELS.map((zone) => (
        <text key={zone.id} className="geo-zone-label" x={zone.x} y={zone.y}>
          {zone.label}
        </text>
      ))}
      {children}
    </svg>
  );
}
