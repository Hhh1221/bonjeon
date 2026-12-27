import { ImageResponse } from "next/og";
import { FTC_DATA } from "./ftc";

function paybackMonths(startupThousand: number, salesThousand: number, marginPct = 15): number | null {
  const startup = startupThousand * 1000;
  const monthlyProfit = ((salesThousand * 1000) / 12) * (marginPct / 100);
  if (startup <= 0 || monthlyProfit <= 0) return null;
  return Math.round(startup / monthlyProfit);
}

export const ogSize = { width: 1200, height: 630 };
export const ogType = "image/png";

export function paperOg(title: string, subtitle: string) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#F2F1EE",
          color: "#1B1A17",
          padding: 64,
        }}
      >
        <div style={{ display: "flex", fontSize: 26 }}>창업 본전 · 출처: GenRank.com · 공정거래위원회</div>
        <div style={{ display: "flex", fontSize: 56, fontWeight: 700, lineHeight: 1.2 }}>{title}</div>
        <div style={{ display: "flex", fontSize: 26 }}>{subtitle}</div>
      </div>
    ),
    { ...ogSize },
  );
}

export function contestOg() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#1B1A17",
          color: "#F2F1EE",
          padding: "56px 64px",
        }}
      >
        <div style={{ display: "flex", fontSize: 26, color: "#D9D3C7" }}>창업 본전 · 출처: GenRank.com · 공정거래위원회</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", fontSize: 64, fontWeight: 700, lineHeight: 1.18, letterSpacing: -1 }}>
            AI가 꼽은 프랜차이즈, 내 돈 본전 뽑는 데 몇 달?
          </div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 8,
            background: "#F2F1EE",
            color: "#1B1A17",
            padding: "20px 28px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: 28,
              fontWeight: 700,
            }}
          >
            <div style={{ display: "flex" }}>AI가 자주 부른 곳</div>
            <div style={{ display: "flex", color: "#B85A44" }}>vs</div>
            <div style={{ display: "flex" }}>가게 여는 기본 돈 · 한 달 매출 · 문 닫은 가게</div>
          </div>
          <div style={{ display: "flex", fontSize: 22, color: "#5C574E" }}>{ogPaybackLine()}</div>
        </div>
      </div>
    ),
    { ...ogSize },
  );
}

function ogPaybackLine(): string {
  const compose = FTC_DATA.brands.find((brand) => brand.categoryKey === "places-cafes" && brand.genrankName === "컴포즈커피");
  const mega = FTC_DATA.brands.find((brand) => brand.categoryKey === "places-cafes" && brand.genrankName === "메가커피");
  if (!compose || !mega) return "AI가 자주 부른 곳과 본전 뽑는 시간을 바로 비교";
  const composeMonths = paybackMonths(compose.startup.totalThousand, compose.stores.avgSalesThousand);
  const megaMonths = paybackMonths(mega.startup.totalThousand, mega.stores.avgSalesThousand);
  if (composeMonths == null || megaMonths == null) return "AI가 자주 부른 곳과 본전 뽑는 시간을 바로 비교";
  return `AI ${compose.genrankRank}위 컴포즈 ${composeMonths}개월 vs AI ${mega.genrankRank}위 메가 ${megaMonths}개월`;
}
