"use client";

import type { ContributionDay } from "@/lib/contributions";
import { cn } from "@/lib/utils";
import { memo, useRef, useState } from "react";

const LEVELS = [
  "bg-neutral-100 dark:bg-neutral-900",
  "bg-neutral-300 dark:bg-neutral-700",
  "bg-neutral-400 dark:bg-neutral-500",
  "bg-neutral-600 dark:bg-neutral-300",
  "bg-neutral-950 dark:bg-neutral-50",
];
/** Phones show about six months, so that days stay big enough to tap. */
const PHONE_WEEKS = 27;

const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

const plural = (count: number) => `${count.toLocaleString("en-US")} ${count === 1 ? "contribution" : "contributions"}`;

/** Memoised because pointing at a day only changes the caption, and there are about 370 cells. */
const Weeks = memo(function Weeks({ days }: { days: ContributionDay[] }) {
  const weeks = Array.from({ length: Math.ceil(days.length / 7) }, (_, i) => days.slice(i * 7, i * 7 + 7));
  return weeks.map((week, i) => {
    const firstOfMonth = week.find((day) => day.date.endsWith("-01"));
    return (
      <div key={week[0].date} className={cn("relative flex-1 flex-col gap-[3px]", i < weeks.length - PHONE_WEEKS ? "hidden md:flex" : "flex")}>
        {/* A label in the last two weeks would run off the edge. */}
        {firstOfMonth && i < weeks.length - 2 && (
          <span className="absolute -top-6 left-0 text-sm text-muted-foreground">{format(firstOfMonth.date, { month: "short" })}</span>
        )}
        {week.map(({ date, level }) => (
          <span key={date} data-date={date} className={cn("aspect-square rounded-[3px] hover:ring-2 hover:ring-blue-500", LEVELS[level])} />
        ))}
      </div>
    );
  });
});

/** `days` is every day in order, starting on a Sunday, as GitHub lists them. */
export const ContributionGraph = ({ days }: { days: ContributionDay[] }) => {
  const [selected, setSelected] = useState<ContributionDay | null>(null);
  const total = `${plural(days.reduce((sum, day) => sum + day.count, 0))} in the last year`;

  const touchRef = useRef(false);

  const dayAt = (event: React.MouseEvent) => {
    const { date } = (event.target as HTMLElement).dataset;
    return days.find((day) => day.date === date) ?? null;
  };

  const handlePointerOver = (event: React.PointerEvent) => {
    const day = dayAt(event);
    if (event.pointerType !== "touch" && day) setSelected(day);
  };

  /** A tap picks a day, so that scrolling past doesn't. Tapping it again, or a gap, brings back the total. */
  const handleClick = (event: React.MouseEvent) => {
    if (!touchRef.current) return;
    const day = dayAt(event);
    setSelected(day === selected ? null : day);
  };

  return (
    <figure>
      <div
        role="img"
        aria-label={`GitHub contribution graph: ${total}`}
        className="flex gap-[3px] pt-6"
        onPointerDown={(event) => (touchRef.current = event.pointerType === "touch")}
        onPointerOver={handlePointerOver}
        onPointerLeave={(event) => event.pointerType !== "touch" && setSelected(null)}
        onClick={handleClick}
      >
        <Weeks days={days} />
      </div>
      <figcaption className="mt-3 text-sm text-muted-foreground">
        {selected ? `${plural(selected.count)} on ${format(selected.date, { month: "long", day: "numeric", year: "numeric" })}` : total}
      </figcaption>
    </figure>
  );
};
