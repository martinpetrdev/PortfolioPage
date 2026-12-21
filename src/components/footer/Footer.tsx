import { cacheLife } from "next/cache";

type Day = {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
};

const LEVEL_OPACITY = [0.07, 0.3, 0.5, 0.75, 1];

async function getContributions(): Promise<Day[]> {
  "use cache";
  cacheLife("hours");

  try {
    const res = await fetch(
      "https://github-contributions-api.jogruber.de/v4/martinpetrdev?y=all",
    );
    if (!res.ok) return [];

    const { contributions } = (await res.json()) as { contributions: Day[] };
    const today = new Date().toISOString().slice(0, 10);

    return contributions
      .filter((d) => d.date <= today)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-7 * 52 * 3);
  } catch {
    return [];
  }
}

function CommitGraph({ days }: { days: Day[] }) {
  // Monday-first rows: pad the first column so weekdays line up.
  const pad = (new Date(days[0].date).getUTCDay() + 6) % 7;

  return (
    <div aria-hidden className="flex justify-end overflow-hidden opacity-60">
      <div className="grid shrink-0 grid-flow-col grid-rows-7 auto-cols-[11px] gap-[3px]">
        {Array.from({ length: pad }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: static padding
          <span key={`pad-${i}`} />
        ))}
        {days.map((d) => (
          <span
            key={d.date}
            className="size-[11px] rounded-[2px] bg-white"
            style={{ opacity: LEVEL_OPACITY[d.level] }}
          />
        ))}
      </div>
    </div>
  );
}

function lastYearTotal(days: Day[]) {
  const yearAgo = new Date(days.at(-1)?.date ?? 0);
  yearAgo.setUTCFullYear(yearAgo.getUTCFullYear() - 1);

  const since = yearAgo.toISOString().slice(0, 10);

  return days
    .filter((d) => d.date > since)
    .reduce((sum, d) => sum + d.count, 0);
}

export async function Footer() {
  "use cache";
  cacheLife("hours");

  const days = await getContributions();

  return (
    <footer className="sticky bottom-0 bg-black text-white [--pad:1.5rem] md:[--pad:3rem]">
      <p className="px-(--pad) pt-[calc(var(--pad)*2)] pb-[calc(var(--pad)*1.5)] font-display font-semibold text-[clamp(2.5rem,9vw,8rem)] leading-none tracking-[-0.03em]">
        Martin Petr
      </p>
      <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 px-(--pad) pb-3 text-sm text-white/50">
        <p>© {new Date().getFullYear()} Martin Petr. All rights reserved.</p>
        {days.length > 0 && (
          <p>
            {lastYearTotal(days).toLocaleString("en-US")} contributions in the
            last year ·{" "}
            <a
              href="https://github.com/martinpetrdev"
              target="_blank"
              rel="noreferrer"
              className="text-white/80 underline-offset-4 hover:text-white hover:underline"
            >
              GitHub ↗
            </a>
          </p>
        )}
      </div>
      {days.length > 0 && <CommitGraph days={days} />}
    </footer>
  );
}
