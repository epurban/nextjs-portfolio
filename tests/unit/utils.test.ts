import { afterEach, describe, expect, it, vi } from "vitest";
import { cn, getYearsOfExperience } from "@/lib/utils";

describe("cn", () => {
  it("drops falsy classes and lets the last conflicting Tailwind class win", () => {
    expect(cn("px-2 text-sm", false, undefined, "px-4")).toBe("text-sm px-4");
  });
});

describe("getYearsOfExperience", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ["2020-06-01", 0],
    ["2020-07-02", 1],
    ["2026-06-15", 6],
    ["2026-07-15", 7],
  ])("on %s returns %i completed years since July 2019", (now, years) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(now));
    expect(getYearsOfExperience()).toBe(years);
  });
});
