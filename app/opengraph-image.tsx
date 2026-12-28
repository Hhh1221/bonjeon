import { ImageResponse } from "next/og";
import { ogSize, ogType } from "@/lib/og";

export const size = ogSize;
export const contentType = ogType;
export const alt = "랭크빌리지 · 순위뽑기 · 창업 본전 · 출처: GenRank.com";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#F7F2E7",
          color: "#1F4D3E",
          padding: 40,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "100%",
            border: "3px solid #1F4D3E",
            borderRadius: 28,
            background: "#F7F2E7",
            padding: "36px 44px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div style={{ display: "flex", fontSize: 28, fontWeight: 700, color: "#B84A39" }}>랭크빌리지</div>
            <div style={{ display: "flex", fontSize: 24, color: "#1F4D3E" }}>출처: GenRank.com</div>
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 28,
              fontSize: 64,
              fontWeight: 800,
              color: "#1F4D3E",
              lineHeight: 1.15,
            }}
          >
            순위뽑기
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 12,
              fontSize: 30,
              color: "#B84A39",
              lineHeight: 1.35,
            }}
          >
            AI 언급이 많을수록 무거워지는 캡슐 뽑기
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 36,
              gap: 18,
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                background: "#1F4D3E",
                color: "#F7F2E7",
                borderRadius: 20,
                padding: "22px 24px",
              }}
            >
              <div style={{ display: "flex", fontSize: 28, fontWeight: 700 }}>순위뽑기</div>
              <div style={{ display: "flex", marginTop: 8, fontSize: 22 }}>캡슐 뽑기</div>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                background: "#B84A39",
                color: "#F7F2E7",
                borderRadius: 20,
                padding: "22px 24px",
              }}
            >
              <div style={{ display: "flex", fontSize: 28, fontWeight: 700 }}>창업 본전</div>
              <div style={{ display: "flex", marginTop: 8, fontSize: 22 }}>양도양수 비교</div>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...ogSize },
  );
}
