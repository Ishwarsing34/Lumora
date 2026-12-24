/**
 * Single source of truth for branding. Rename the product here.
 */
export const siteConfig = {
  name: "Lumora",
  tagline: "See what happens on your website",
  description:
    "A simple, private dashboard that shows how many people visit your website, how they found it and what they like. Free and open source.",
  /** Public URL of the source code (AGPL-3.0 §13 asks network users to be offered the source). */
  sourceUrl: process.env.NEXT_PUBLIC_SOURCE_URL ?? "",
  demoEmail: "demo@lumora.local",
} as const;
