import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

const CTA = () => (
  <section className="border-t-[1.5px] border-line bg-lamp text-lamp-ink">
    <div className="mx-auto w-full max-w-[1320px] px-4 py-20 sm:px-8 lg:py-28">
      <h2 className="text-[clamp(2.9rem,8.2vw,7.25rem)] font-bold leading-[0.94] !tracking-[-0.05em]">
        Find out who&apos;s visiting.
      </h2>
      <div className="mt-8 flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
        <p className="max-w-[34rem] text-lg sm:text-xl">
          It&apos;s free. You need a website and a Google account. The demo
          needs neither.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button
            asChild
            size="lg"
            className="bg-lamp-ink text-white hover:bg-lamp-ink/85"
          >
            <Link href="/projects">
              Start for free <ArrowRight />
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="border-lamp-ink bg-transparent text-lamp-ink hover:bg-lamp-ink/10"
          >
            <Link href="/demo">Look around the demo</Link>
          </Button>
        </div>
      </div>
    </div>
  </section>
);

export default CTA;
