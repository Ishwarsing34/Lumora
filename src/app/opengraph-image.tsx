import { ImageResponse } from "next/og";

export const alt = "Lumora: see what happens on your website";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  const bars = [32, 48, 40, 64, 56, 80, 72, 96, 88, 120, 104, 150];
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "#FFCB29",
        color: "#17181C",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <svg width="72" height="72" viewBox="0 0 64 64">
          <rect width="64" height="64" rx="16" fill="#17181C" />
          <path d="M28 15A21 21 0 0 1 49 36H28Z" fill="#FFCB29" />
          <path d="M16 15H23.5V41.5H49V49H16Z" fill="#fff" />
        </svg>
        <div style={{ fontSize: 46, fontWeight: 700, letterSpacing: -1 }}>
          Lumora
        </div>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 98,
          fontWeight: 700,
          letterSpacing: -4,
          lineHeight: 1,
        }}
      >
        <span>See what happens</span>
        <span>on your website.</span>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          gap: 12,
          height: 150,
        }}
      >
        {bars.map((h, i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: h,
              borderRadius: "8px 8px 0 0",
              background: i === bars.length - 1 ? "#fff" : "#17181C",
            }}
          />
        ))}
      </div>
    </div>,
    size,
  );
}
