import { AuroraBackground, Reveal } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

const CTA = () => {
  return (
    <section className="mx-auto w-full max-w-screen-xl px-4 pb-24 lg:px-20 lg:pb-32">
      <Reveal>
        <div className="gradient-border relative isolate overflow-hidden rounded-[2rem] bg-card/60 px-6 py-16 text-center sm:py-24">
          <AuroraBackground intensity={0.9} />
          <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center gap-6">
            <h2 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Ready to meet your{" "}
              <span className="text-aurora pr-1 font-serif font-normal italic">
                visitors
              </span>
              ?
            </h2>
            <p className="text-base text-muted-foreground sm:text-lg">
              It&apos;s free, and you only need a website and a Google account.
              Want to look around first? The live demo needs no sign-up.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild variant="aurora" size="lg" className="h-12 px-8">
                <Link href="/projects">
                  Start for free <ArrowRight />
                </Link>
              </Button>
              <Button asChild variant="glass" size="lg" className="h-12 px-8">
                <Link href="/demo">Look around the demo</Link>
              </Button>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
};

export default CTA;
