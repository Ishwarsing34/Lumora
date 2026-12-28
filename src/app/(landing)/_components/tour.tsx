import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";
import dark from "@/assets/dashboard-dark.png";
import light from "@/assets/dashboard-light.png";

const NOTES = [
  {
    title: "Goals",
    body: "Pick what matters, like a sign-up or an order, and see how many visitors get there.",
  },
  {
    title: "Reading depth",
    body: "See how far down the page people get and which links they click.",
  },
  {
    title: "Speed",
    body: "See how quickly your pages load for real visitors, and which ones are slow.",
  },
  {
    title: "Sharing",
    body: "Send a read-only link to your team, or download the numbers as a spreadsheet.",
  },
];

const ALT =
  "The Lumora dashboard: visitor totals, a traffic chart, people online now, top pages and where visitors came from";

const Tour = () => (
  <section
    aria-labelledby="tour-heading"
    className="mx-auto w-full max-w-[1440px] px-2 sm:px-4"
  >
    <div className="slab overflow-hidden rounded-[1.75rem] px-4 pt-14 sm:px-10 sm:pt-20 lg:px-16">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <h2
          id="tour-heading"
          className="max-w-3xl text-4xl font-bold leading-[1.02] sm:text-6xl"
        >
          Everything on one page.
        </h2>
        <Button asChild variant="lamp" size="lg" className="self-start">
          <Link href="/demo">Open this dashboard</Link>
        </Button>
      </div>
      <dl className="mt-10 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
        {NOTES.map((n) => (
          <div key={n.title} className="border-t-[1.5px] border-slab-line pt-4">
            <dt className="text-lg font-bold">{n.title}</dt>
            <dd className="mt-1 text-slab-muted">{n.body}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-14 h-[52vw] max-h-[640px] overflow-hidden rounded-t-2xl border-x border-t border-slab-line">
        <Image
          src={light}
          alt={ALT}
          sizes="(min-width: 1440px) 1300px, 95vw"
          className="w-full dark:hidden"
        />
        <Image
          src={dark}
          alt={ALT}
          sizes="(min-width: 1440px) 1300px, 95vw"
          className="hidden w-full dark:block"
        />
      </div>
    </div>
  </section>
);

export default Tour;
