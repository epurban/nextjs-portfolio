import { describe, expect, it } from "vitest";
import { Honeycomb, type StepOptions } from "@/lib/honeycomb";

const FRAME = 1 / 30;
const options: StepOptions = { diameter: 400, drift: true, cycle: true, pointer: null, animate: true };

/** Runs the honeycomb and returns the skills highlighted, in order. */
function run(honeycomb: Honeycomb, seconds: number, overrides: Partial<StepOptions> = {}, each?: () => void) {
  const highlighted: (number | null)[] = [];
  for (let time = 0; time < seconds; time += FRAME) {
    honeycomb.step(FRAME, { ...options, ...overrides });
    if (honeycomb.active !== highlighted.at(-1)) highlighted.push(honeycomb.active);
    each?.();
  }
  return highlighted;
}

describe("Honeycomb", () => {
  it.each([400, 330, 290])("highlights every skill in the order given, for 2 seconds each, at %ipx", (diameter) => {
    const honeycomb = new Honeycomb(46, diameter);
    const turns = [{ skill: honeycomb.active, seconds: 0 }];
    run(honeycomb, 260, { diameter }, () => {
      if (honeycomb.active !== turns.at(-1)!.skill) turns.push({ skill: honeycomb.active, seconds: 0 });
      turns.at(-1)!.seconds += FRAME;
    });
    expect(turns.length).toBeGreaterThan(100);
    expect(turns.map(({ skill }) => skill)).toEqual(turns.map((_, i) => i % 46));
    for (const { seconds } of turns.slice(1, -1)) expect(Math.abs(seconds - 2)).toBeLessThan(0.1);
  });

  it("starts with the first skill in the middle", () => {
    const honeycomb = new Honeycomb(46);
    expect(honeycomb.active).toBe(0);
    const { x, y } = honeycomb.dots[0];
    expect(Math.hypot(x, y)).toBeLessThan(60);
  });

  it("keeps the highlighted dot well inside the rim, and every dot inside it", () => {
    const honeycomb = new Honeycomb(46);
    run(honeycomb, 120, {}, () => {
      const active = honeycomb.dots[honeycomb.active!];
      expect(Math.hypot(active.x, active.y)).toBeLessThan(150);
      for (const { x, y, scale } of honeycomb.dots) if (scale > 0) expect(Math.hypot(x, y)).toBeLessThan(200 + 15);
    });
  });

  it("never overlaps two resting dots", () => {
    const honeycomb = new Honeycomb(46);
    run(honeycomb, 60, { animate: false }, () => {
      const shown = honeycomb.dots.filter(({ scale }, i) => scale > 0.5 && i !== honeycomb.active);
      shown.forEach((a, i) => shown.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(40)));
    });
  });

  it("keeps filling when there are fewer skills than places", () => {
    expect(new Set(run(new Honeycomb(5), 120)).size).toBe(5);
    expect(() => run(new Honeycomb(0), 5)).not.toThrow();
  });

  it("highlights what is under the pointer, grows it and pushes its neighbours away", () => {
    const honeycomb = new Honeycomb(46);
    const target = honeycomb.dots.findIndex(({ x, y, scale }, i) => i !== honeycomb.active && scale === 1 && Math.hypot(x, y) < 130);
    const pointer = { x: honeycomb.dots[target].x, y: honeycomb.dots[target].y };
    expect(run(honeycomb, 5, { pointer, drift: false })).toEqual([target]);
    expect(honeycomb.dots[target].scale).toBeCloseTo(1.5, 1);
    const nearest = Math.min(
      ...honeycomb.dots.filter((dot, i) => i !== target && dot.scale > 0).map((dot) => Math.hypot(dot.x - honeycomb.dots[target].x, dot.y - honeycomb.dots[target].y)),
    );
    expect(nearest).toBeGreaterThan(62);
  });

  it("keeps a dot near the rim highlighted after the pointer leaves, if it isn't cycling", () => {
    const honeycomb = new Honeycomb(46);
    const rim = honeycomb.dots.findIndex(({ scale }) => scale > 0.55 && scale < 0.75);
    const { x, y } = honeycomb.dots[rim];
    const still = { drift: false, cycle: false };
    expect(run(honeycomb, 1, { ...still, pointer: { x, y } })).toEqual([rim]);
    expect(run(honeycomb, 5, still)).toEqual([rim]);
  });

  it("stands still when told not to drift or cycle", () => {
    const honeycomb = new Honeycomb(46);
    run(honeycomb, 2, { drift: false, cycle: false });
    const before = structuredClone(honeycomb.dots);
    expect(run(honeycomb, 10, { drift: false, cycle: false })).toHaveLength(1);
    honeycomb.dots.forEach((dot, i) => expect(dot.x).toBeCloseTo(before[i].x, 1));
  });

  it.each([400, 320])("shows every skill at %ipx without drifting, by itself or by stepping", (diameter) => {
    const still = { diameter, drift: false };
    const expectShown = (honeycomb: Honeycomb) => {
      expect(honeycomb.dots[honeycomb.active!].scale).toBeGreaterThan(1.3);
      expect(new Set(honeycomb.dots.filter(({ scale }) => scale > 0).map(({ x, y }) => `${x} ${y}`)).size).toBe(
        honeycomb.dots.filter(({ scale }) => scale > 0).length,
      );
    };
    const cycling = new Honeycomb(46, diameter);
    const seen = run(cycling, 130, { ...still, animate: false }, () => expectShown(cycling));
    expect(new Set(seen).size).toBe(46);

    const stepping = new Honeycomb(46, diameter);
    for (let i = 1; i <= 46; i++) {
      stepping.move(1);
      expect(stepping.active).toBe(i % 46);
      run(stepping, 1, { ...still, cycle: false });
      expectShown(stepping);
    }
    // Everything still fits when it starts drifting again.
    expect(new Set(run(stepping, 240, { diameter })).size).toBe(46);
  });

  it("steps through the skills in both directions and wraps", () => {
    const honeycomb = new Honeycomb(46);
    honeycomb.move(1);
    expect(honeycomb.active).toBe(1);
    honeycomb.move(-1);
    expect(honeycomb.active).toBe(0);
    honeycomb.move(-1);
    expect(honeycomb.active).toBe(45);
    honeycomb.move(1);
    expect(honeycomb.active).toBe(0);
  });
});
