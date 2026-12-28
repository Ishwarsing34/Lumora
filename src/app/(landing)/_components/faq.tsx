import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { FAQS } from "@/config/faq";

const FAQ = () => (
  <section
    id="faq"
    aria-labelledby="faq-heading"
    className="mx-auto grid w-full max-w-[1320px] gap-10 px-4 pb-20 sm:px-8 lg:grid-cols-[1fr_1.9fr] lg:gap-16 lg:pb-28"
  >
    <div>
      <h2
        id="faq-heading"
        className="text-4xl font-bold leading-[1.02] sm:text-6xl"
      >
        Questions
      </h2>
      <p className="mt-4 text-lg text-muted-foreground">
        Simple ones first, technical ones at the end.
      </p>
    </div>
    <Accordion
      type="single"
      collapsible
      defaultValue="item-0"
      className="border-t-[1.5px] border-line"
    >
      {FAQS.map((item, i) => (
        <AccordionItem
          key={item.question}
          value={`item-${i}`}
          className="border-b-[1.5px] border-line"
        >
          <AccordionTrigger className="gap-4 py-5 text-lg font-bold decoration-lamp decoration-[3px] underline-offset-4 sm:text-xl">
            {item.question}
          </AccordionTrigger>
          <AccordionContent className="max-w-2xl pb-6 text-lg leading-relaxed text-muted-foreground">
            {item.answer}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  </section>
);

export default FAQ;
