import { About } from "@/components/about/About";
import { UnderConstruction } from "@/components/construction/UnderConstruction";
import { MainHero } from "@/components/hero/MainHero";

export default function Page() {
  return (
    <div>
      <MainHero />
      <About />
      <UnderConstruction />
    </div>
  );
}
