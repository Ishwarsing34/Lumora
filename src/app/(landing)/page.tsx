import { Audience, Privacy } from "./_components/audience";
import CTA from "./_components/cta";
import FAQ from "./_components/faq";
import Perks from "./_components/features";
import Hero from "./_components/hero";
import HowItWorks from "./_components/how-it-works";
import Questions from "./_components/questions";
import Story from "./_components/story";

const HomePage = () => {
  return (
    <div className="relative flex w-full flex-col overflow-x-hidden">
      <Hero />
      <Story />
      <Questions />
      <Perks />
      <Audience />
      <HowItWorks />
      <Privacy />
      <FAQ />
      <CTA />
    </div>
  );
};

export default HomePage;
