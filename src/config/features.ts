export type FeatureKey =
  "realtime" | "goals" | "performance" | "engagement" | "privacy" | "share";

export interface FeaturesItem {
  key: FeatureKey;
  title: string;
  description: string;
  /** aurora hue css var, e.g. var(--aurora-aqua) */
  hue: string;
  /** grid placement classes (lg breakpoint) */
  span: string;
}

export const Features: FeaturesItem[] = [
  {
    key: "realtime",
    title: "Real-time visitors",
    description:
      "Watch people land, browse and leave as it happens. No refresh, no waiting for tomorrow's report.",
    hue: "var(--aurora-lime)",
    span: "lg:col-span-4 lg:row-span-1",
  },
  {
    key: "goals",
    title: "Goals & conversions",
    description:
      "Turn any event or page into a goal and see exactly which sources convert.",
    hue: "var(--aurora-violet)",
    span: "lg:col-span-2 lg:row-span-2",
  },
  {
    key: "performance",
    title: "Web Vitals",
    description: "LCP, CLS and INP from real users, not lab guesses.",
    hue: "var(--aurora-aqua)",
    span: "lg:col-span-2",
  },
  {
    key: "engagement",
    title: "Engagement",
    description:
      "Scroll depth and outbound clicks reveal what truly gets read.",
    hue: "var(--aurora-amber)",
    span: "lg:col-span-2",
  },
  {
    key: "privacy",
    title: "Privacy-first by design",
    description:
      "Cookieless daily hashing. No IPs stored, no fingerprints, no consent banners.",
    hue: "var(--aurora-coral)",
    span: "lg:col-span-3",
  },
  {
    key: "share",
    title: "Share & export",
    description:
      "Public dashboard links, CSV export and a clean API for your own tooling.",
    hue: "var(--aurora-aqua)",
    span: "lg:col-span-3",
  },
];
