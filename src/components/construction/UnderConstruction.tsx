import { Background } from "@/components/elementary/background";
import { buttonVariants } from "@/components/elementary/button";

const CVS = [
  { lang: "en", label: "CV in English", variant: "accent" },
  { lang: "cs", label: "CV in Czech", variant: "outline" },
] as const;

export function UnderConstruction() {
  return (
    <section
      id="cv"
      aria-labelledby="construction-title"
      className="relative overflow-x-clip border-foreground/15 border-t px-(--pad) py-[calc(var(--pad)*3)] [--pad:1.5rem] md:[--pad:3rem]"
    >
      <Background />
      <h2
        id="construction-title"
        className="font-display font-semibold text-[clamp(2rem,6vw,4.5rem)] leading-[1.04] tracking-[-0.025em]"
      >
        Still under <span className="text-accent-strong">construction.</span>
      </h2>
      <p className="mt-6 max-w-[46ch] text-lg text-muted leading-[1.55] text-pretty">
        Projects, experience and contact are on their way. Until then, my CV has
        all of it.
      </p>
      <div className="relative mt-10 flex flex-wrap gap-4">
        {CVS.map((cv) => (
          <a
            key={cv.lang}
            href={`/cv/${cv.lang}.pdf`}
            hrefLang={cv.lang}
            download
            className={buttonVariants(cv.variant)}
          >
            {cv.label}
          </a>
        ))}
      </div>
    </section>
  );
}
