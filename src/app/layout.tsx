import { Toaster } from "@/components/ui/sonner";
import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { jetbrainsMono, satoshi } from "./fonts";
import "./globals.css";
import Provider from "./provider";

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Lumora: see what happens on your website",
    template: "%s | Lumora",
  },
  description:
    "Cookieless, open-source web analytics. Real-time visitors, goals, performance and engagement insights in one clear dashboard.",
  keywords: [
    "web analytics",
    "privacy-first analytics",
    "cookieless analytics",
    "real-time dashboard",
    "Google Analytics alternative",
  ],
  openGraph: {
    type: "website",
    title: "Lumora: see what happens on your website",
    description:
      "Cookieless analytics with real-time visitors, goals and performance insights.",
    url: appUrl,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#131417" },
    { media: "(prefers-color-scheme: light)", color: "#f8f9f9" },
  ],
};

// Dogfooding: track this app with itself when NEXT_PUBLIC_SELF_TRACK_DOMAIN is set
const selfTrackDomain = process.env.NEXT_PUBLIC_SELF_TRACK_DOMAIN;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${satoshi.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen antialiased">
        {selfTrackDomain && (
          <Script
            defer
            data-domain={selfTrackDomain}
            src="/tracking-script.js"
          />
        )}
        <Provider>
          {children}
          <Toaster />
        </Provider>
      </body>
    </html>
  );
}
