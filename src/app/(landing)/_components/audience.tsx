import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { Check, X } from "lucide-react";
import { SectionHeading } from "./section-heading";

const PEOPLE = [
  {
    emoji: "🛍️",
    who: "Shop owners",
    why: "Find out which adverts and posts really bring customers.",
  },
  {
    emoji: "✍️",
    who: "Writers and creators",
    why: "See which stories people read to the end.",
  },
  {
    emoji: "🎨",
    who: "Freelancers",
    why: "Know when someone has been looking at your portfolio.",
  },
  {
    emoji: "🚀",
    who: "Small teams",
    why: "Share one clear page everyone can understand.",
  },
];

const SEES = [
  "How many people visited",
  "Which pages they opened",
  "Which country they were in",
  "Whether they used a phone or a computer",
];

const NEVER = [
  "Their name or email address",
  "Their exact location",
  "What they do on other websites",
  "Anything stored in cookies",
];

const List = ({ items, good }: { items: string[]; good?: boolean }) => (
  <ul className="mt-5 space-y-3">
    {items.map((t) => (
      <li key={t} className="flex items-center gap-3">
        <span
          className={`flex size-6 shrink-0 items-center justify-center rounded-full ${
            good
              ? "bg-aurora-lime/15 text-aurora-lime"
              : "bg-aurora-coral/15 text-aurora-coral"
          }`}
        >
          {good ? <Check className="size-4" /> : <X className="size-4" />}
        </span>
        {t}
      </li>
    ))}
  </ul>
);

export const Audience = () => (
  <section
    aria-labelledby="audience-heading"
    className="mx-auto w-full max-w-screen-xl px-4 py-14 lg:px-20 lg:py-20"
  >
    <SectionHeading
      id="audience-heading"
      eyebrow="Who it's for"
      title="If you have a website,"
      accent="it's for you."
      color="text-aurora-amber"
    />
    <Stagger className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {PEOPLE.map((p) => (
        <StaggerItem key={p.who} className="glass rounded-3xl p-6">
          <span aria-hidden className="text-4xl">
            {p.emoji}
          </span>
          <h3 className="mt-5 text-lg font-semibold">{p.who}</h3>
          <p className="mt-1.5 text-muted-foreground">{p.why}</p>
        </StaggerItem>
      ))}
    </Stagger>
  </section>
);

export const Privacy = () => (
  <section
    id="privacy"
    aria-labelledby="privacy-heading"
    className="mx-auto w-full max-w-screen-xl scroll-mt-24 px-4 py-14 lg:px-20 lg:py-20"
  >
    <SectionHeading
      id="privacy-heading"
      eyebrow="Privacy"
      title="It counts people."
      accent="It doesn't follow them."
      color="text-aurora-coral"
    >
      You learn what works on your website. Your visitors stay anonymous.
    </SectionHeading>
    <Reveal className="mt-12 grid overflow-hidden rounded-3xl border border-border/70 md:grid-cols-2">
      <div className="bg-aurora-lime/5 p-8">
        <h3 className="text-xl font-semibold">What Lumora tells you</h3>
        <List items={SEES} good />
      </div>
      <div className="border-t border-border/70 bg-aurora-coral/5 p-8 md:border-l md:border-t-0">
        <h3 className="text-xl font-semibold">What it never collects</h3>
        <List items={NEVER} />
      </div>
    </Reveal>
  </section>
);
