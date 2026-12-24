"use client";

import { Honeycomb, MAX_DIAMETER, type Dot, type Point } from "@/lib/honeycomb";
import { useEffect, useRef, useState } from "react";

/** How long a tapped skill stays highlighted before the honeycomb moves on. */
const TAP_HOLD_MS = 10_000;

interface Skill {
  name: string;
  icon: React.ReactNode;
}

interface SkillPoolProps {
  /** Earlier skills start nearer the centre and are highlighted first. */
  skills: Skill[];
}

const dotStyle = ({ x, y, scale }: Dot) => ({
  transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${scale.toFixed(3)})`,
  opacity: Math.min(1, scale).toFixed(3),
});

export const SkillPool = ({ skills }: SkillPoolProps) => {
  const fieldRef = useRef<HTMLDivElement>(null);
  const honeycombRef = useRef<Honeycomb | null>(null);
  const pointerRef = useRef<Point | null>(null);
  /** From the last pointerdown, because older Safari versions don't say on the click itself. */
  const touchRef = useRef(false);
  const releaseTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [initial] = useState(() => new Honeycomb(skills.length));
  const [active, setActive] = useState(initial.active);
  const [paused, setPaused] = useState(false);
  /** Set while someone browses with the arrow keys. */
  const [held, setHeld] = useState(false);

  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    const honeycomb = (honeycombRef.current ??= new Honeycomb(skills.length, field.clientWidth));
    const dots = Array.from(field.children) as HTMLElement[];
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let previous: number | null = null;

    const draw = (now: number) => {
      // A background tab stops the frames, so cap the gap or everything would jump on return.
      const seconds = previous === null ? 0 : Math.min(0.05, (now - previous) / 1000);
      previous = now;
      const pointer = pointerRef.current;
      honeycomb.step(seconds, {
        diameter: Math.min(MAX_DIAMETER, field.clientWidth),
        drift: !paused && !held && !pointer && !reducedMotion.matches,
        cycle: !paused && !held,
        pointer,
        animate: !reducedMotion.matches,
      });
      honeycomb.dots.forEach((dot, i) => {
        Object.assign(dots[i].style, dotStyle(dot));
        dots[i].toggleAttribute("data-active", i === honeycomb.active);
      });
      field.setAttribute("data-measured", "");
      setActive(honeycomb.active);
      frame = requestAnimationFrame(draw);
    };

    // Only run while it can be seen.
    const observer = new IntersectionObserver((entries) => {
      cancelAnimationFrame(frame);
      previous = null;
      // A busy page can deliver several at once, oldest first.
      if (entries.at(-1)?.isIntersecting) frame = requestAnimationFrame(draw);
    });
    observer.observe(field);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [skills.length, paused, held]);

  useEffect(() => () => clearTimeout(releaseTimerRef.current), []);

  const point = (event: React.MouseEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    clearTimeout(releaseTimerRef.current);
    pointerRef.current = { x: event.clientX - box.left - box.width / 2, y: event.clientY - box.top - box.height / 2 };
  };

  const release = () => {
    clearTimeout(releaseTimerRef.current);
    pointerRef.current = null;
  };

  /** Runs for a tap but not for the start of a scroll, which never becomes a click. */
  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!touchRef.current) return;
    point(event);
    releaseTimerRef.current = setTimeout(release, TAP_HOLD_MS);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const direction = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key] as 1 | -1 | undefined;
    // With a modifier, arrows are browser shortcuts such as Back.
    if (!direction || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    release();
    setHeld(true);
    honeycombRef.current?.move(direction);
  };

  return (
    <div className="flex w-full max-w-[400px] flex-col items-center">
      <ul aria-label="Skills" className="sr-only">
        {skills.map(({ name }) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
      {/* The key replays the entrance for each new name. */}
      <p
        key={active}
        className="h-8 whitespace-nowrap text-2xl font-semibold tracking-tighter animate-in fade-in zoom-in-75 duration-200 motion-reduce:animate-none"
        data-testid="active-skill"
        aria-hidden
      >
        {active === null ? "Skills" : skills[active].name}
      </p>
      <p role="status" className="sr-only">
        {held && active !== null && skills[active].name}
      </p>
      {/* The server lays it out 400px wide. Narrower phones hide that until the first frame has the real width. */}
      <div
        ref={fieldRef}
        role="group"
        aria-label="Skill honeycomb. Use the arrow keys to browse."
        tabIndex={0}
        className="relative aspect-square w-full overflow-hidden rounded-full outline-none transition-opacity duration-300 max-sm:not-data-measured:opacity-0 focus-visible:ring-2 focus-visible:ring-blue-500"
        onPointerDown={(event) => (touchRef.current = event.pointerType === "touch")}
        onPointerMove={(event) => event.pointerType !== "touch" && point(event)}
        onPointerLeave={(event) => event.pointerType !== "touch" && release()}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        onBlur={() => setHeld(false)}
      >
        {skills.map(({ name, icon }, i) => (
          <div
            key={name}
            data-skill={name}
            data-active={i === initial.active ? "" : undefined}
            aria-hidden
            style={dotStyle(initial.dots[i])}
            className="absolute left-1/2 top-1/2 -ml-5 -mt-5 flex size-10 items-center justify-center rounded-full bg-[#F5F5F7] text-black shadow-sm will-change-transform data-active:z-10 data-active:ring-2 data-active:ring-blue-500 data-active:ring-offset-2 data-active:ring-offset-background dark:bg-white"
          >
            {icon}
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setPaused(!paused)}
        className="min-h-11 cursor-pointer rounded-md px-4 text-sm text-neutral-500 outline-none transition-colors hover:text-neutral-800 focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-neutral-400 dark:hover:text-neutral-200"
      >
        {paused ? "Resume" : "Pause"} <span className="sr-only">skill animation</span>
      </button>
    </div>
  );
};
