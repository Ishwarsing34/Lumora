import localFont from "next/font/local";
export { satoshi } from "./satoshi";

// Self-hosted (SIL Open Font License, see OFL.txt): no build-time network
// access and no third-party font requests from visitors. Code snippets only.
export const jetbrainsMono = localFont({
  src: "./jetbrains-mono/jetbrains-mono-latin-wght-normal.woff2",
  weight: "100 800",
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
