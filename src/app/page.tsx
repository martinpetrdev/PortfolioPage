import { About } from "@/components/about/About";
import { UnderConstruction } from "@/components/construction/UnderConstruction";
import { Footer } from "@/components/footer/Footer";
import { MainHero } from "@/components/hero/MainHero";

export default function Page() {
  return (
    <div>
      <main className="relative z-10 bg-background shadow-[0_24px_48px_rgb(0_0_0/0.5)]">
        <MainHero />
        <About />
        <UnderConstruction />
      </main>
      <Footer />
    </div>
  );
}
