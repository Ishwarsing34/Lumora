import localFont from "next/font/local";
export { satoshi } from "./satoshi";

// Self-hosted (SIL Open Font License, see OFL.txt in each folder):
// no build-time network access and no third-party font requests from visitors.

export const instrumentSerif = localFont({
  src: [
    {
      path: "./instrument-serif/instrument-serif-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./instrument-serif/instrument-serif-latin-400-italic.woff2",
      weight: "400",
      style: "italic",
    },
  ],
  variable: "--font-serif",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

export const jetbrainsMono = localFont({
  src: [
    {
      path: "./jetbrains-mono/jetbrains-mono-latin-wght-normal.woff2",
      weight: "100 800",
      style: "normal",
    },
    {
      path: "./jetbrains-mono/jetbrains-mono-latin-wght-italic.woff2",
      weight: "100 800",
      style: "italic",
    },
  ],
  variable: "--font-mono",
  display: "swap",
  fallback: [
    "ui-monospace",
    "SFMono-Regular",
    "Menlo",
    "Consolas",
    "monospace",
  ],
});
