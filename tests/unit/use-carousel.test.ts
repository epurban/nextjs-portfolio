import { act, renderHook } from "@testing-library/react";
import type { PanInfo } from "framer-motion";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCarousel } from "@/hooks/useCarousel";

const ANIMATION_MS = 350;

const setup = (total: number) => {
  const { result } = renderHook(() => useCarousel(total));
  const settle = () => act(() => vi.advanceTimersByTime(ANIMATION_MS));
  const drag = (x: number) => act(() => result.current.handleDragEnd(new MouseEvent("mouseup"), { offset: { x, y: 0 } } as PanInfo));
  return { result, settle, drag };
};

describe("useCarousel", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts on the first image, not yet navigated", () => {
    const { result } = setup(3);
    expect(result.current).toMatchObject({ currentIndex: 0, hasNavigated: false, showControls: false });
  });

  it("steps right and wraps from the last image to the first", () => {
    const { result, settle } = setup(3);
    for (const expected of [1, 2, 0]) {
      act(() => result.current.navigate("right"));
      expect(result.current).toMatchObject({ currentIndex: expected, slideDirection: "right", hasNavigated: true });
      settle();
    }
  });

  it("wraps left from the first image to the last", () => {
    const { result } = setup(3);
    act(() => result.current.navigate("left"));
    expect(result.current).toMatchObject({ currentIndex: 2, slideDirection: "left" });
  });

  it("ignores navigation until the running slide finishes", () => {
    const { result, settle } = setup(4);
    act(() => result.current.navigate("right"));
    act(() => result.current.navigate("right"));
    act(() => result.current.goToIndex(3));
    expect(result.current.currentIndex).toBe(1);
    settle();
    act(() => result.current.navigate("right"));
    expect(result.current.currentIndex).toBe(2);
  });

  it.each([0, 1])("does nothing with %i images", (total) => {
    const { result, drag } = setup(total);
    act(() => result.current.navigate("right"));
    act(() => result.current.goToIndex(1));
    drag(-200);
    expect(result.current).toMatchObject({ currentIndex: 0, hasNavigated: false });
  });

  it.each([
    { from: 1, to: 2, direction: "right" },
    { from: 2, to: 1, direction: "left" },
    { from: 3, to: 0, direction: "right" },
    { from: 0, to: 3, direction: "left" },
  ])("goToIndex($to) from $from slides $direction", ({ from, to, direction }) => {
    const { result, settle } = setup(4);
    if (from !== 0) {
      act(() => result.current.goToIndex(from));
      settle();
    }
    act(() => result.current.goToIndex(to));
    expect(result.current).toMatchObject({ currentIndex: to, slideDirection: direction });
  });

  it.each([
    { x: -51, index: 1 },
    { x: 51, index: 2 },
    { x: -50, index: 0 },
    { x: 50, index: 0 },
  ])("a drag of $x px ends on image $index", ({ x, index }) => {
    const { result, drag } = setup(3);
    drag(x);
    expect(result.current.currentIndex).toBe(index);
  });

  it("reset clears the navigated flag and keeps the image", () => {
    const { result } = setup(3);
    act(() => result.current.navigate("right"));
    act(() => result.current.reset());
    expect(result.current).toMatchObject({ currentIndex: 1, hasNavigated: false });
  });
});
