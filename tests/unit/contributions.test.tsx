import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ContributionGraph } from "@/components/ContributionGraph";
import { getContributions, parseContributions, type ContributionDay } from "@/lib/contributions";

/** GitHub's markup, trimmed: the tooltip follows its cell, and rows are weekdays rather than weeks. */
const cell = (id: string, date: string, level: number, tip: string) =>
  `<td tabindex="0" data-ix="0" style="width: 11px" data-date="${date}" id="${id}" data-level="${level}" role="gridcell" class="ContributionCalendar-day"></td>
  <tool-tip id="tooltip-${id}" for="${id}" popover="manual" class="sr-only">${tip}</tool-tip>`;
const HTML = [
  cell("day-0-0", "2026-03-01", 0, "No contributions on March 1st."),
  cell("day-0-1", "2026-03-08", 4, "1,204 contributions on March 8th."),
  cell("day-1-0", "2026-03-02", 1, "1 contribution on March 2nd."),
].join("\n");

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("parseContributions", () => {
  it("reads every day in date order", () => {
    expect(parseContributions(HTML)).toEqual([
      { date: "2026-03-01", count: 0, level: 0 },
      { date: "2026-03-02", count: 1, level: 1 },
      { date: "2026-03-08", count: 1204, level: 4 },
    ]);
  });

  it("returns null for markup it doesn't recognise, rather than wrong numbers", () => {
    expect(parseContributions("<html></html>")).toBeNull();
    expect(parseContributions(HTML.replace("1,204 contributions", "Lots"))).toBeNull();
    expect(parseContributions(HTML.replace('data-level="4"', ""))).toBeNull();
  });
});

describe("getContributions", () => {
  it.each([
    ["GitHub is down", () => Promise.reject(new Error("offline"))],
    ["GitHub answers with an error", () => Promise.resolve(new Response("", { status: 429 }))],
    ["the markup changed", () => Promise.resolve(new Response("<html></html>"))],
  ])("returns null and logs it when %s", async (_, fetch) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn(fetch));
    expect(await getContributions("someone")).toBeNull();
    expect(log).toHaveBeenCalledOnce();
  });
});

it("throws from a daily refresh, so Next keeps the last good page", async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(new Response("", { status: 429 }))));
  await expect(getContributions("someone")).rejects.toThrow("429");
  vi.stubEnv("NEXT_PHASE", "phase-production-build");
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(await getContributions("someone")).toBeNull();
});

describe("ContributionGraph", () => {
  const days: ContributionDay[] = Array.from({ length: 369 }, (_, i) => ({
    date: new Date(Date.UTC(2025, 11, 21 + i)).toISOString().slice(0, 10),
    count: i === 100 ? 1 : 4,
    level: 2,
  }));

  it("totals the days and labels each month once", () => {
    render(<ContributionGraph days={days} />);
    expect(screen.getByRole("img", { name: "GitHub contribution graph: 1,473 contributions in the last year" })).toBeInTheDocument();
    for (const month of ["Jan", "Feb", "Jun", "Dec"]) expect(screen.getAllByText(month)).toHaveLength(1);
  });

  it("shows the count for the day under the pointer", () => {
    const { container } = render(<ContributionGraph days={days} />);
    fireEvent.pointerOver(container.querySelector('[data-date="2026-03-31"]')!);
    expect(screen.getByText("1 contribution on March 31, 2026")).toBeInTheDocument();
    fireEvent.pointerLeave(screen.getByRole("img"));
    expect(screen.getByText("1,473 contributions in the last year")).toBeInTheDocument();
  });

  it("picks a tapped day, and brings the total back when it is tapped again", () => {
    const { container } = render(<ContributionGraph days={days} />);
    const day = container.querySelector('[data-date="2026-03-31"]')!;
    const tap = () => {
      fireEvent.pointerDown(day, { pointerType: "touch" });
      fireEvent.pointerOver(day, { pointerType: "touch" });
      fireEvent.pointerLeave(screen.getByRole("img"), { pointerType: "touch" });
      fireEvent.click(day);
    };
    tap();
    expect(screen.getByText("1 contribution on March 31, 2026")).toBeInTheDocument();
    tap();
    expect(screen.getByText("1,473 contributions in the last year")).toBeInTheDocument();
  });
});
