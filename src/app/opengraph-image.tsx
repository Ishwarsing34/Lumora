import { ImageResponse } from "next/og";

export const alt = "Lumora — privacy-first, real-time web analytics";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  const bars = [32, 48, 40, 64, 56, 80, 72, 96, 88, 120, 104, 140];
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "#07060d",
        backgroundImage:
          "radial-gradient(circle at 15% 20%, rgba(139,92,246,0.55), transparent 45%), radial-gradient(circle at 85% 15%, rgba(34,211,238,0.4), transparent 40%), radial-gradient(circle at 70% 95%, rgba(251,113,133,0.45), transparent 45%)",
        color: "white",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: 20,
            background: "linear-gradient(135deg,#8B5CF6,#FB7185)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 40,
            fontWeight: 700,
          }}
        >
          L
        </div>
        <div style={{ fontSize: 44, fontWeight: 700, letterSpacing: -1 }}>
          Lumora
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div
          style={{
            fontSize: 76,
            fontWeight: 700,
            letterSpacing: -2,
            lineHeight: 1.05,
          }}
        >
          Analytics that respect
        </div>
        <div
          style={{
            fontSize: 76,
            fontWeight: 700,
            letterSpacing: -2,
            lineHeight: 1.05,
            color: "#c4b5fd",
          }}
        >
          your visitors.
        </div>
        <div
          style={{ fontSize: 28, color: "rgba(255,255,255,0.7)", marginTop: 8 }}
        >
          Cookieless · real-time · open source
        </div>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          gap: 12,
          height: 140,
        }}
      >
        {bars.map((h, i) => (
          <div
            key={i}
            style={{
              width: 56,
              height: h,
              borderRadius: 10,
              background:
                i === bars.length - 1 ? "#A3E635" : "rgba(255,255,255,0.18)",
            }}
          />
        ))}
      </div>
    </div>,
    size,
  );
}
