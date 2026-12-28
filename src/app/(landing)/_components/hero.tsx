import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Playground } from "./playground";

const Hero = () => (
  <section
    aria-labelledby="hero-heading"
    className="mx-auto w-full max-w-[1320px] px-4 pb-20 pt-12 sm:px-8 sm:pt-16 lg:pb-28"
  >
    <h1
      id="hero-heading"
      className="text-[clamp(2.9rem,8.2vw,7.25rem)] font-bold leading-[0.94] !tracking-[-0.05em]"
    >
      See what happens
      <br />
      on your <span className="marker">website.</span>
    </h1>
    <div className="mt-7 flex flex-col gap-7 lg:mt-9 lg:flex-row lg:items-end lg:justify-between">
      <p className="max-w-[34rem] text-pretty text-lg text-muted-foreground sm:text-xl">
        Lumora shows you how many people visit, how they found you and what they
        like. One page, in plain words, free.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button asChild variant="lamp" size="lg">
          <Link href="/projects">
            Start for free <ArrowRight />
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/demo">See a live demo</Link>
        </Button>
      </div>
    </div>
    <Playground />
  </section>
);

export default Hero;
