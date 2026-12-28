import CTA from "./_components/cta";
import FAQ from "./_components/faq";
import Hero from "./_components/hero";
import HowItWorks from "./_components/how-it-works";
import LightsOn from "./_components/lights-on";
import Privacy from "./_components/privacy";
import Questions from "./_components/questions";
import Tour from "./_components/tour";

const HomePage = () => (
  <div className="flex w-full flex-col overflow-x-clip">
    <Hero />
    <LightsOn />
    <Questions />
    <Tour />
    <HowItWorks />
    <Privacy />
    <FAQ />
    <CTA />
  </div>
);

export default HomePage;
