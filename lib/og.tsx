import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };
export const ogType = "image/png";

export function contestOg() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#F5EEDB",
          color: "#231F1D",
          padding: 36,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "100%",
            border: "6px solid #231F1D",
            borderRadius: 36,
            background: "#D1493E",
            padding: 24,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              background: "#FFF9EC",
              border: "4px solid #231F1D",
              borderRadius: 18,
              padding: "12px 18px",
              fontSize: 28,
              fontWeight: 800,
            }}
          >
            <span>순위뽑기</span>
            <span>출처: GenRank.com</span>
          </div>
          <div
            style={{
              display: "flex",
              flex: 1,
              marginTop: 18,
              border: "4px solid #231F1D",
              borderRadius: 18,
              background: "#F7E7C8",
              position: "relative",
            }}
          >
            <div
              style={{
                display: "flex",
                position: "absolute",
                left: 520,
                top: 24,
                width: 18,
                height: 150,
                background: "#231F1D",
              }}
            />
            <div
              style={{
                display: "flex",
                position: "absolute",
                left: 470,
                top: 168,
                width: 120,
                height: 28,
                background: "#D1493E",
                border: "4px solid #231F1D",
                borderRadius: 8,
              }}
            />
            <div
              style={{
                display: "flex",
                position: "absolute",
                left: 430,
                top: 250,
                width: 150,
                height: 150,
                borderRadius: 80,
                background: "#E7C9A0",
                border: "4px solid #231F1D",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 28,
                fontWeight: 800,
              }}
            >
              인기
            </div>
            <div
              style={{
                display: "flex",
                position: "absolute",
                left: 70,
                top: 360,
                width: 78,
                height: 78,
                borderRadius: 40,
                background: "#F2D27A",
                border: "4px solid #231F1D",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 20,
                fontWeight: 800,
              }}
            >
              희귀
            </div>
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 16,
              color: "#FFF9EC",
              fontSize: 26,
              fontWeight: 700,
            }}
          >
            AI가 많이 부를수록 무거워서 미끄러집니다 · 순위뽑기 · 출처: GenRank.com
          </div>
        </div>
      </div>
    ),
    { ...ogSize },
  );
}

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
          background: "#F5EEDB",
          color: "#231F1D",
          padding: 64,
        }}
      >
        <div style={{ display: "flex", fontSize: 26 }}>순위뽑기 · 출처: GenRank.com</div>
        <div style={{ display: "flex", fontSize: 56, fontWeight: 700, lineHeight: 1.2 }}>{title}</div>
        <div style={{ display: "flex", fontSize: 26 }}>{subtitle}</div>
      </div>
    ),
    { ...ogSize },
  );
}
