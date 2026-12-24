import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SkillPool } from "@/components/SkillPool";
import { isMobileDevice } from "@/lib/utils";

// jsdom defines `ontouchstart`, so the real check always answers "mobile" here.
vi.mock("@/lib/utils", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/utils")>()),
  isMobileDevice: vi.fn(),
}));

const NAMES = ["React", "Go", "Redis", "AWS", "Git"];
const skills = NAMES.map((name) => ({ name, icon: <span>{`${name} icon`}</span> }));

const pool = () => screen.getByRole("list", { name: "Skills" });
const dots = () => within(pool()).getAllByRole("listitem");
/** The skill named above the dots, or "Skills" when none is highlighted. */
const label = () => pool().querySelector("p")?.textContent;
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe("SkillPool", () => {
  beforeEach(() => {
    vi.mocked(isMobileDevice).mockReturnValue(false);
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders one focusable dot per skill, each with its own icon", () => {
    render(<SkillPool skills={skills} />);
    expect(dots().map((dot) => dot.textContent)).toEqual(NAMES.map((name) => `${name} icon`));
    for (const dot of dots()) expect(dot).toHaveAttribute("tabindex", "0");
    expect(label()).toBe("Skills");
  });

  it("cycles through every skill once before it repeats one", () => {
    render(<SkillPool skills={skills} />);
    const round = () =>
      NAMES.map(() => {
        advance(2500);
        return label();
      });
    expect(round().sort()).toEqual([...NAMES].sort());
    expect(round().sort()).toEqual([...NAMES].sort());
  });

  it("names the hovered skill and pauses the cycle, then resumes 5 seconds after the last move", () => {
    render(<SkillPool skills={skills} />);
    fireEvent.pointerMove(pool());
    fireEvent.mouseEnter(dots()[2]);
    expect(label()).toBe("Redis");

    advance(4999);
    expect(label()).toBe("Redis");

    // Moving again restarts the 5 seconds.
    fireEvent.pointerMove(pool());
    advance(4999);
    expect(label()).toBe("Redis");

    // Once resumed it cycles again, so over a full round it names every skill.
    const seen = new Set<string | null | undefined>();
    advance(1);
    for (let i = 0; i < NAMES.length * 2; i++) {
      seen.add(label());
      advance(2500);
    }
    expect(Array.from(seen).sort()).toEqual([...NAMES].sort());
  });

  it("names a skill focused with the keyboard until it loses focus", () => {
    render(<SkillPool skills={skills} />);
    fireEvent.keyDown(dots()[0], { key: "Tab" });
    fireEvent.focus(dots()[1]);
    expect(label()).toBe("Go");
    fireEvent.blur(dots()[1]);
    expect(label()).toBe("Skills");
  });

  it("does not treat focus from a mouse click as keyboard focus", () => {
    render(<SkillPool skills={skills} />);
    fireEvent.mouseDown(dots()[1]);
    fireEvent.focus(dots()[1]);
    expect(label()).toBe("Skills");
  });

  it("on touch devices, a tap names the skill and holds it for 10 seconds", () => {
    vi.mocked(isMobileDevice).mockReturnValue(true);
    render(<SkillPool skills={skills} />);
    // A tap: browsers send touchstart, then emulated mouse events, then click.
    fireEvent.touchStart(dots()[3]);
    fireEvent.mouseEnter(dots()[3]);
    fireEvent.click(dots()[3]);
    expect(label()).toBe("AWS");
    advance(9999);
    expect(label()).toBe("AWS");

    const seen = new Set<string | null | undefined>();
    advance(1);
    for (let i = 0; i < NAMES.length; i++) {
      advance(2500);
      seen.add(label());
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it("stops its timers on unmount", () => {
    const { unmount } = render(<SkillPool skills={skills} />);
    fireEvent.pointerMove(pool());
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
