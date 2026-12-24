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
    title: "See visitors live",
    description:
      "Watch people arrive and look around your website as it happens. No waiting for tomorrow's report.",
    hue: "var(--aurora-lime)",
    span: "lg:col-span-4 lg:row-span-1",
  },
  {
    key: "goals",
    title: "Track what matters",
    description:
      "Pick a goal, like a sign-up or an order, and see how many visitors get there and where they came from.",
    hue: "var(--aurora-violet)",
    span: "lg:col-span-2 lg:row-span-2",
  },
  {
    key: "performance",
    title: "Is my site fast?",
    description: "See how quickly your pages load for real visitors.",
    hue: "var(--aurora-aqua)",
    span: "lg:col-span-2",
  },
  {
    key: "engagement",
    title: "Do people read it?",
    description:
      "See how far down the page people get and which links they click.",
    hue: "var(--aurora-amber)",
    span: "lg:col-span-2",
  },
  {
    key: "privacy",
    title: "Respects your visitors",
    description:
      "Visitors are counted, never identified. Lumora itself uses no tracking cookies.",
    hue: "var(--aurora-coral)",
    span: "lg:col-span-3",
  },
  {
    key: "share",
    title: "Easy to share",
    description:
      "Send a link to your team or client, or download your numbers as a spreadsheet.",
    hue: "var(--aurora-aqua)",
    span: "lg:col-span-3",
  },
];
