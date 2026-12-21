export type FAQItem = {
  question: string;
  answer: string;
};

export const FAQS: FAQItem[] = [
  {
    question: "Is Lumora GDPR-friendly? Do I need a cookie banner?",
    answer:
      "Lumora sets no cookies and stores no personal data. Visitors are counted with a daily-rotating, salted hash of non-identifying request data, so there is nothing to consent to and no banner to show.",
  },
  {
    question: "How do you count visitors without cookies?",
    answer:
      "Each visit is reduced to a one-way hash that changes every day. We can tell that two pageviews came from the same browser today, but we can never identify who it was or follow them across days or sites.",
  },
  {
    question: "Does it work with single-page apps?",
    answer:
      "Yes. The tracking script listens to the History API, so client-side route changes in Next.js, React Router, Vue and similar frameworks are recorded as pageviews automatically.",
  },
  {
    question: "Can I track custom events and goals?",
    answer:
      'Absolutely. Call window.lumora.event("signup") (or window.lumora.event("cta", "Start trial")) from anywhere in your code, then mark that event as a goal to see conversion rates in your dashboard.',
  },
  {
    question: "Can I self-host it?",
    answer:
      "Yes. Lumora is open source and ships with a Dockerfile and docker-compose setup. Bring a Postgres database, set your environment variables, and you own every byte of your data.",
  },
  {
    question: "How much does it cost?",
    answer:
      "It is free and open source. Run it yourself with Docker, or deploy it to your favourite platform at no licence cost.",
  },
];
