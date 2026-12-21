import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { FAQS } from "@/config/faq";

const FAQ = () => {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="mx-auto w-full max-w-screen-xl scroll-mt-24 px-4 py-20 lg:px-20 lg:py-28"
    >
      <Reveal className="flex flex-col items-center gap-4 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-aurora-violet">
          FAQ
        </p>
        <h2
          id="faq-heading"
          className="text-4xl font-bold tracking-tight sm:text-5xl"
        >
          Questions?{" "}
          <span className="text-aurora pr-1 font-serif font-normal italic">
            Answers.
          </span>
        </h2>
        <p className="max-w-xl text-muted-foreground">
          Everything you need to know about privacy, tracking and running Lumora
          yourself.
        </p>
      </Reveal>

      <Stagger className="mx-auto mt-12 max-w-3xl" stagger={0.07}>
        <Accordion type="single" collapsible className="space-y-3">
          {FAQS.map((item, i) => (
            <StaggerItem key={item.question}>
              <AccordionItem
                value={`item-${i}`}
                className="glass rounded-2xl border px-5 transition-colors data-[state=open]:border-aurora-violet/50"
              >
                <AccordionTrigger className="py-5 text-left text-base font-medium hover:no-underline [&[data-state=open]>svg]:text-aurora-violet">
                  {item.question}
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            </StaggerItem>
          ))}
        </Accordion>
      </Stagger>
    </section>
  );
};

export default FAQ;
