import CTA from "./_components/cta";
import FAQ from "./_components/faq";
import Perks from "./_components/features";
import Hero from "./_components/hero";
import HowItWorks from "./_components/how-it-works";
import StatsBand from "./_components/stats-band";

const HomePage = () => {
  return (
    <div className="relative flex w-full flex-col overflow-x-hidden">
      <Hero />
      <StatsBand />
      <Perks />
      <HowItWorks />
      <FAQ />
      <CTA />
    </div>
  );
};

export default HomePage;
