/**
 * Single source of truth for branding. Rename the product here.
 */
export const siteConfig = {
  name: "Lumora",
  tagline: "Privacy-first, real-time web analytics",
  description:
    "Cookieless, open-source web analytics. Real-time visitors, goals, performance and engagement insights in one beautiful dashboard.",
  /** Public URL of the source code (AGPL-3.0 §13 asks network users to be offered the source). */
  sourceUrl: process.env.NEXT_PUBLIC_SOURCE_URL ?? "",
  demoEmail: "demo@lumora.local",
} as const;
