import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SkillPool } from "@/components/SkillPool";

const NAMES = ["React", "Go", "Redis", "AWS", "Git"];
const skills = NAMES.map((name) => ({ name, icon: <span>{`${name} icon`}</span> }));

let setVisible: (...visible: boolean[]) => void;
class IntersectionObserverStub {
  constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
    setVisible = (...visible) => callback(visible.map((isIntersecting) => ({ isIntersecting })));
  }
  observe() {
    setVisible(true);
  }
  disconnect() {}
}

const field = () => screen.getByRole("group", { name: /honeycomb/ });
const label = () => screen.getByTestId("active-skill").textContent;
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe("SkillPool", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.stubGlobal("IntersectionObserver", IntersectionObserverStub);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(400);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("lists every skill for screen readers, and draws each icon once", () => {
    render(<SkillPool skills={skills} />);
    const list = screen.getByRole("list", { name: "Skills" });
    expect(within(list).getAllByRole("listitem").map((item) => item.textContent)).toEqual(NAMES);
    for (const name of NAMES) expect(screen.getAllByText(`${name} icon`)).toHaveLength(1);
  });

  it("is already laid out in the server's HTML", () => {
    const html = renderToString(<SkillPool skills={skills} />);
    expect(html).toMatch(/data-active="" [^>]*scale\(1\.500\)/);
  });

  it("names a new skill about every 2.5 seconds", () => {
    render(<SkillPool skills={skills} />);
    const seen = new Set([label()]);
    for (let i = 0; i < 12; i++) {
      advance(2600);
      seen.add(label());
    }
    expect(seen.size).toBe(NAMES.length);
  });

  it("pauses and resumes", () => {
    render(<SkillPool skills={skills} />);
    fireEvent.click(screen.getByRole("button", { name: "Pause skill animation" }));
    const name = label();
    advance(20_000);
    expect(label()).toBe(name);
    fireEvent.click(screen.getByRole("button", { name: "Resume skill animation" }));
    advance(3000);
    expect(label()).not.toBe(name);
  });

  it("holds a tapped skill for ten seconds, even if the browser's click doesn't say it was a touch", () => {
    render(<SkillPool skills={skills} />);
    advance(50);
    const dot = document.querySelector<HTMLElement>("[data-skill]:not([data-active])")!;
    const [, x, y] = dot.style.transform.match(/translate\((.+)px, (.+)px\)/)!;
    // jsdom puts every box at 0,0 with no size, so its centre is the origin.
    const at = { clientX: Number(x), clientY: Number(y) };
    fireEvent.pointerDown(field(), { pointerType: "touch" });
    fireEvent(field(), new MouseEvent("click", { bubbles: true, ...at }));
    advance(50);
    expect(label()).toBe(dot.dataset.skill);
    advance(9000);
    expect(label()).toBe(dot.dataset.skill);
    advance(5000);
    expect(label()).not.toBe(dot.dataset.skill);
  });

  it("arrow keys browse the skills and hold until focus leaves", () => {
    render(<SkillPool skills={skills} />);
    const first = label();
    fireEvent.keyDown(field(), { key: "ArrowRight" });
    advance(50);
    const second = label();
    expect(second).not.toBe(first);
    advance(20_000);
    expect(label()).toBe(second);
    fireEvent.blur(field());
    advance(3000);
    expect(label()).not.toBe(second);
  });

  it("announces the skill to screen readers only while browsing with the keys", () => {
    render(<SkillPool skills={skills} />);
    advance(3000);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    fireEvent.keyDown(field(), { key: "ArrowRight" });
    advance(50);
    expect(screen.getByRole("status")).toHaveTextContent(label()!);
  });

  it("leaves browser shortcuts such as Alt+Left alone", () => {
    render(<SkillPool skills={skills} />);
    const name = label();
    // fireEvent returns false when the default was prevented.
    for (const modifier of ["altKey", "ctrlKey", "metaKey", "shiftKey"]) {
      expect(fireEvent.keyDown(field(), { key: "ArrowLeft", [modifier]: true })).toBe(true);
    }
    advance(50);
    expect(label()).toBe(name);
  });

  it("goes by the latest of several visibility changes", () => {
    render(<SkillPool skills={skills} />);
    act(() => setVisible(false, true));
    const name = label();
    advance(3000);
    expect(label()).not.toBe(name);
  });

  it("does nothing while it is off screen, and stops on unmount", () => {
    const { unmount } = render(<SkillPool skills={skills} />);
    act(() => setVisible(false));
    const name = label();
    advance(20_000);
    expect(label()).toBe(name);
    act(() => setVisible(true));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
