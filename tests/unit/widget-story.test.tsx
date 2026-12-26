import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WidgetStory } from "@/components/WidgetStory";

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

let reducedMotion: boolean;
let setInPosition: (inPosition: boolean) => void;
const play = vi.fn();
const pause = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  reducedMotion = false;
  let playing = false;
  vi.stubGlobal("matchMedia", () => ({ matches: reducedMotion }));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        setInPosition = (isIntersecting) => act(() => callback([{ isIntersecting }]));
      }
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(HTMLMediaElement.prototype, "paused", "get").mockImplementation(() => !playing);
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(async function (this: HTMLMediaElement) {
    playing = true;
    play(this.muted);
    fireEvent.play(this);
  });
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(function (this: HTMLMediaElement) {
    if (!playing) return;
    playing = false;
    pause();
    fireEvent.pause(this);
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  play.mockClear();
  pause.mockClear();
});

describe("WidgetStory with the drawing", () => {
  it("sends the message first, then opens the Pick’Em tab", () => {
    render(<WidgetStory />);
    fireEvent.click(button("More than 71.5 Receiving Yards for T. Brandt"));
    expect(screen.getByText("The page sends a message over the bridge")).not.toHaveClass("text-muted-foreground");
    expect(screen.getByText("Pick6 opens in the Pick’Em tab")).toHaveClass("text-muted-foreground");
    advance(1000);
    expect(screen.getByText("Pick6 opens in the Pick’Em tab")).not.toHaveClass("text-muted-foreground");
    expect(screen.getByRole("status")).toHaveTextContent("Pick6 opened in the Pick’Em tab with T. Brandt");
  });

  it("moves the keyboard's place to the tab that a pick opens", () => {
    render(<WidgetStory />);
    const more = button("More than 71.5 Receiving Yards for T. Brandt");
    more.focus();
    fireEvent.click(more);
    advance(1000);
    expect(button("Pick’Em")).toHaveFocus();
    expect(button("Pick’Em")).toHaveAttribute("aria-pressed", "true");
  });

  it("claims no message was sent when the Pick’Em tab itself is tapped", () => {
    render(<WidgetStory />);
    fireEvent.click(button("Pick’Em"));
    expect(button("Pick’Em")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("The page sends a message over the bridge")).toHaveClass("text-muted-foreground");
    expect(screen.getByText("The app opens the deeplink")).toHaveClass("text-muted-foreground");
  });

  it("returns to the Sports tab to show a state", () => {
    render(<WidgetStory />);
    fireEvent.click(button(/I led testing/));
    fireEvent.click(button("Pick’Em"));
    fireEvent.click(button("Loading"));
    expect(button("Sports")).toHaveAttribute("aria-pressed", "true");
  });

  it("plays through the states to test, until one is chosen", () => {
    render(<WidgetStory />);
    fireEvent.click(button(/I led testing/));
    expect(button("Loading")).toHaveAttribute("aria-pressed", "true");
    advance(1500);
    expect(button("Ready")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(button("Loading"));
    advance(5000);
    expect(button("Loading")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(button(/I led testing/));
    advance(1500);
    advance(1500);
    expect(button("Picked")).toHaveAttribute("aria-pressed", "true");
  });

  it("drops a pending change when another step is chosen", () => {
    render(<WidgetStory />);
    fireEvent.click(button(/It talks to the native app/));
    fireEvent.click(button(/We made it fast/));
    advance(5000);
    expect(button(/We made it fast/)).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/^After/)).toBeInTheDocument();
  });
});

describe("WidgetStory with a recording", () => {
  it("plays muted while in position, and pauses out of it", () => {
    render(<WidgetStory recording="/a.mp4" />);
    expect(play).not.toHaveBeenCalled();
    setInPosition(true);
    expect(play).toHaveBeenCalledExactlyOnceWith(true);
    setInPosition(false);
    expect(pause).toHaveBeenCalledOnce();
  });

  it("stays paused once the visitor pauses it, until they press Play", () => {
    render(<WidgetStory recording="/a.mp4" />);
    setInPosition(true);
    fireEvent.click(button("Pause recording"));
    setInPosition(false);
    setInPosition(true);
    expect(play).toHaveBeenCalledOnce();
    fireEvent.click(button("Play recording"));
    expect(play).toHaveBeenCalledTimes(2);
  });

  it("waits for Play with reduced motion", () => {
    reducedMotion = true;
    render(<WidgetStory recording="/a.mp4" />);
    setInPosition(true);
    expect(play).not.toHaveBeenCalled();
    fireEvent.click(button("Play recording"));
    expect(play).toHaveBeenCalledOnce();
  });

  it("swaps to the drawing for the testing step", () => {
    render(<WidgetStory recording="/a.mp4" />);
    expect(screen.queryByText("Build Your Picks Lineup")).toBeNull();
    fireEvent.click(button(/I led testing/));
    expect(screen.getByText("Build Your Picks Lineup")).toBeInTheDocument();
  });
});
