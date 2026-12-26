"use client";

import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";

/** Made up, so that the drawing never goes out of date. */
const PLAYERS = [
  { name: "D. Mercer", position: "QB", game: "BOS @ MIA", line: "268.5", stat: "Passing Yards" },
  { name: "T. Brandt", position: "WR", game: "DEN @ SEA", line: "71.5", stat: "Receiving Yards" },
  { name: "M. Holloway", position: "RB", game: "BOS @ MIA", line: "54.5", stat: "Rushing Yards" },
];

export interface Pick {
  player: (typeof PLAYERS)[number];
  side: "More" | "Less";
}

export const SAMPLE_PICK: Pick = { player: PLAYERS[0], side: "More" };

const Bar = ({ className }: { className: string }) => <div className={cn("rounded-md bg-neutral-800", className)} />;

const GameRow = () => (
  <div className="flex items-center gap-2.5 py-2.5">
    <div className="flex flex-1 flex-col gap-1.5">
      <Bar className="h-2.5 w-[70%]" />
      <Bar className="h-2.5 w-[45%]" />
    </div>
    <Bar className="h-9 w-[52px]" />
    <Bar className="h-9 w-[52px]" />
  </div>
);

const LoadingCard = () => (
  <div className="flex h-[184px] w-[136px] shrink-0 flex-col items-center gap-2 rounded-xl border border-neutral-700 px-3 py-4">
    <Bar className="h-3 w-[65%]" />
    <Bar className="h-2.5 w-[45%]" />
    <Bar className="mt-5 h-6 w-[30%]" />
    <Bar className="mt-auto h-11 w-full" />
  </div>
);

interface PlayerCardProps {
  player: Pick["player"];
  picked: Pick["side"] | null;
  onPick: (side: Pick["side"]) => void;
}

const PlayerCard = ({ player, picked, onPick }: PlayerCardProps) => (
  <div className="flex h-[184px] w-[136px] shrink-0 flex-col items-center rounded-xl border border-neutral-700 text-center text-xs">
    <p className="pt-3 text-sm font-semibold">
      {player.name} <span className="text-xs font-normal text-neutral-400">{player.position}</span>
    </p>
    <p className="text-neutral-400">{player.game}</p>
    <p className="mt-3 text-[22px] leading-tight font-semibold tabular-nums">{player.line}</p>
    <p className="text-neutral-300">{player.stat}</p>
    <div className="mt-auto flex w-full gap-0.5 p-1.5">
      {(["More", "Less"] as const).map((side) => (
        <button
          key={side}
          type="button"
          aria-label={`${side} than ${player.line} ${player.stat} for ${player.name}`}
          aria-pressed={picked === side}
          onClick={() => onPick(side)}
          className={cn(
            "h-11 flex-1 cursor-pointer rounded-sm text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
            side === "More" ? "rounded-l-lg" : "rounded-r-lg",
            picked === side ? "bg-blue-600" : "bg-neutral-800 hover:bg-neutral-700",
          )}
        >
          {side}
        </button>
      ))}
    </div>
  </div>
);

export const PhoneFrame = ({ children }: { children: React.ReactNode }) => (
  <div className="h-[610px] w-[300px] max-w-full shrink-0 rounded-[50px] bg-black p-2.5 shadow-2xl ring-2 ring-neutral-300 dark:ring-neutral-600">
    <div className="relative h-full overflow-hidden rounded-[40px] bg-neutral-900 text-white">
      {children}
      <div aria-hidden className="absolute top-2.5 left-1/2 z-10 h-6 w-[84px] -translate-x-1/2 rounded-full bg-black" />
    </div>
  </div>
);

interface WidgetScreenProps {
  /** Outlines the widget and dims the app around it. */
  outlined: boolean;
  loading: boolean;
  pick: Pick | null;
  /** Whether the Pick’Em tab is open, instead of Sports. */
  opened: boolean;
  onPick: (pick: Pick) => void;
  onOpen: () => void;
  onBack: () => void;
}

const TAB = "flex min-h-11 items-center border-b-2 text-[13px] font-semibold";
const PANEL = "absolute inset-0 transition-[translate,visibility] duration-500 motion-reduce:transition-none";

/** A simplified drawing of the DraftKings Sports app: the widget in its Sports tab, and Pick6 in its Pick’Em tab. */
export const WidgetScreen = ({ outlined, loading, pick, opened, onPick, onOpen, onBack }: WidgetScreenProps) => {
  const pickEmRef = useRef<HTMLButtonElement>(null);
  const pickedInPhoneRef = useRef(false);

  // What was pressed is now in the hidden tab, so the keyboard's place moves to the open one.
  useEffect(() => {
    if (opened && pickedInPhoneRef.current) pickEmRef.current?.focus({ preventScroll: true });
    pickedInPhoneRef.current = false;
  }, [opened]);

  const handlePick = (next: Pick) => {
    pickedInPhoneRef.current = true;
    onPick(next);
  };

  const tab = (active: boolean) =>
    cn(
      TAB,
      "cursor-pointer outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500 motion-reduce:transition-none",
      active ? "border-white" : "border-transparent text-neutral-400 hover:text-white",
    );
  const surroundings = cn("px-1.5 transition-opacity duration-300 motion-reduce:transition-none", outlined && "opacity-35");

  return (
    <div className="flex h-full flex-col pt-10">
      <div role="group" aria-label="App tabs" className="flex justify-between border-b border-neutral-800 px-4">
        <button type="button" aria-pressed={!opened} onClick={onBack} className={tab(!opened)}>
          Sports
        </button>
        {["Predictions", "Casino"].map((name) => (
          <span key={name} aria-hidden className={cn(TAB, "border-transparent text-neutral-400")}>
            {name}
          </span>
        ))}
        <button ref={pickEmRef} type="button" aria-pressed={opened} onClick={onOpen} className={tab(opened)}>
          Pick’Em
        </button>
      </div>
      <div className="relative flex-1 overflow-hidden">
        <div inert={opened} className={cn(PANEL, "px-2.5 pt-2", opened && "invisible -translate-x-full")}>
          <div className={surroundings}>
            <GameRow />
            {/* Left out on small screens, so that more of the widget shows under the steps. */}
            <div className="hidden lg:block">
              <GameRow />
            </div>
          </div>
          <div className={cn("my-2 rounded-[14px] bg-neutral-950 transition-shadow motion-reduce:transition-none", outlined && "ring-3 ring-blue-500")}>
            <div className="flex items-center justify-between px-3.5 py-1 text-sm font-semibold whitespace-nowrap">
              <p>Build Your Picks Lineup</p>
              <button
                type="button"
                onClick={() => handlePick(SAMPLE_PICK)}
                className="min-h-11 cursor-pointer rounded-md text-blue-400 outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                Pick Now
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto px-3.5 pb-3.5 [scrollbar-width:none]">
              {loading
                ? PLAYERS.map(({ name }) => <LoadingCard key={name} />)
                : PLAYERS.map((player) => (
                    <PlayerCard key={player.name} player={player} picked={pick?.player === player ? pick.side : null} onPick={(side) => handlePick({ player, side })} />
                  ))}
            </div>
          </div>
          <div className={surroundings}>
            <GameRow />
            <GameRow />
            <GameRow />
            <GameRow />
          </div>
        </div>
        <div inert={!opened} className={cn(PANEL, "flex flex-col gap-2.5 px-4 pt-4 text-sm", !opened && "invisible translate-x-full")}>
          <p className="pb-1.5 text-lg font-bold tracking-tight">Pick6</p>
          {pick && (
            <div className="rounded-xl border-2 border-blue-500 p-3.5">
              <p className="font-semibold">{pick.player.name}</p>
              <p className="text-neutral-300">
                {pick.side} than {pick.player.line} {pick.player.stat}
              </p>
            </div>
          )}
          {Array.from({ length: pick ? 2 : 3 }, (_, i) => (
            <p key={i} className="rounded-xl border border-dashed border-neutral-600 px-3.5 py-5 text-neutral-400">
              {pick ? "Add another player" : "Add a player"}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
};

/** Plays while it is near the middle of the window, unless the visitor paused it or prefers reduced motion. */
export const Recording = ({ src }: { src: string }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const pausedByVisitorRef = useRef(false);
  const [playing, setPlaying] = useState(false);

  const play = (video: HTMLVideoElement) => {
    // React leaves `muted` out of the server's HTML, and browsers only autoplay muted videos.
    video.muted = true;
    // Refused in Low Power Mode, for example. The button still works.
    video.play().catch(() => {});
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.at(-1)?.isIntersecting) video.pause();
        else if (!pausedByVisitorRef.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) play(video);
      },
      { rootMargin: "-30% 0px" },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const handleToggle = () => {
    const video = videoRef.current;
    if (!video) return;
    pausedByVisitorRef.current = !video.paused;
    if (video.paused) play(video);
    else video.pause();
  };

  return (
    <>
      <video
        ref={videoRef}
        // The time makes iOS show the first frame before it plays.
        src={`${src}#t=0.001`}
        aria-label="Screen recording of the widget in the DraftKings Sports app"
        className="absolute inset-0 size-full object-cover"
        muted
        loop
        playsInline
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        type="button"
        onClick={handleToggle}
        className="absolute right-4 bottom-4 z-10 min-h-11 cursor-pointer rounded-full bg-black/70 px-4 text-sm font-semibold text-white outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        {playing ? "Pause" : "Play"} <span className="sr-only">recording</span>
      </button>
    </>
  );
};
