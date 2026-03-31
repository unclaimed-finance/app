import { ImageResponse } from "next/og";
import { type NextRequest } from "next/server";

export const runtime = "edge";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const amount = searchParams.get("amount") ?? "?";
  const asset = searchParams.get("asset") ?? "ETH";
  const protocol = searchParams.get("protocol") ?? "DeFi";

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#0A0C1A",
        fontFamily: "system-ui, sans-serif",
        position: "relative",
      }}
    >
      {/* Logo top-left */}
      <div
        style={{
          position: "absolute",
          top: 44,
          left: 52,
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}
      >
        <span style={{ fontSize: 26 }}>🔓</span>
        <span style={{ color: "#3B82F6", fontSize: 20, fontWeight: 700 }}>Unclaimed</span>
        <span style={{ color: "#F1F5F9", fontSize: 20, fontWeight: 700 }}>Finance</span>
      </div>

      {/* Left bag */}
      <div
        style={{
          position: "absolute",
          left: 40,
          bottom: 30,
          display: "flex",
          fontSize: 200,
          opacity: 0.15,
        }}
      >
        💰
      </div>

      {/* Right bag */}
      <div
        style={{
          position: "absolute",
          right: 40,
          bottom: 30,
          display: "flex",
          fontSize: 200,
          opacity: 0.15,
        }}
      >
        💰
      </div>

      {/* Main content — centered */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", fontSize: 80, marginBottom: 16 }}>
          🎉
        </div>

        <div style={{ display: "flex", color: "#64748B", fontSize: 28, marginBottom: 16 }}>
          I just recovered
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: 16,
          }}
        >
          <span style={{ color: "#22C55E", fontSize: 100, fontWeight: 800, lineHeight: 1 }}>
            {amount}
          </span>
          <span style={{ color: "#16a34a", fontSize: 64, fontWeight: 700 }}>
            {asset}
          </span>
        </div>

      </div>

      {/* Bottom CTA */}
      <div
        style={{
          position: "absolute",
          bottom: 44,
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <span style={{ color: "#475569", fontSize: 18 }}>Check yours at</span>
        <span style={{ color: "#F59E0B", fontSize: 18, fontWeight: 700 }}>unclaimed.finance</span>
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
