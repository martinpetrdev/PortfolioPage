import {
  Button,
  ButtonArrow,
  buttonVariants,
} from "@/components/elementary/button";

export default function Page() {
  return (
    <div className="flex flex-wrap items-center gap-6 p-12">
      <p className="font-display">Test</p>
      <Button>
        View project <ButtonArrow />
      </Button>
      <Button variant="outline">Test</Button>
      <Button variant="ghost">Test</Button>
      <Button variant="text">Test</Button>
      <a href="/cv.pdf" className={buttonVariants("accent")}>
        Download CV
      </a>
    </div>
  );
}
