export type FAQItem = {
  question: string;
  answer: string;
};

export const FAQS: FAQItem[] = [
  {
    question: "What is Lumora, in one sentence?",
    answer:
      "It's a page that shows you how many people visit your website, how they found it and what they looked at.",
  },
  {
    question: "Do I need to be technical to use it?",
    answer:
      "No. The dashboard is made to be read by anyone. The only technical part is pasting one line into your website, and whoever built your site can do that for you.",
  },
  {
    question: "Who is it for?",
    answer:
      "Anyone with a website: shop owners checking which posts bring customers, writers who want to know what gets read, freelancers with a portfolio, and small teams who want one page everyone understands.",
  },
  {
    question: "Will it slow down my website?",
    answer:
      "You shouldn't notice it. The script is about 3.5 KB when it's sent, smaller than most icons, and it loads in the background after your page.",
  },
  {
    question: "Do I need a cookie banner for it?",
    answer:
      "Lumora sets no cookies on your website and doesn't store names, emails or IP addresses. Rules differ from country to country, and other tools on your site may still need a banner, so check what applies to you.",
  },
  {
    question: "How do you count visitors without cookies?",
    answer:
      "Each visitor gets a scrambled code that changes every day. Lumora can tell that two page views came from the same browser today, but not who it was, and it can't follow them to the next day or to other sites.",
  },
  {
    question: "Does it work with single-page apps?",
    answer:
      "Yes. The tracking script listens to the History API, so client-side route changes in Next.js, React Router, Vue and similar frameworks are recorded as pageviews automatically.",
  },
  {
    question: "Can I track custom events and goals?",
    answer:
      'Yes. Call window.lumora.event("signup") (or window.lumora.event("cta", "Start trial")) from anywhere in your code, then mark that event as a goal to see conversion rates in your dashboard.',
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
