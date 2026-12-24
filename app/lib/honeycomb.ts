/** Distance between dots in a row, and between rows. */
const COLUMN_GAP = 58.9;
const ROW_GAP = 51;
/** The lattice wraps at 471 x 408px, so it can fill a circle up to 400px wide. Rows must be even for it to tile. */
const COLUMNS = 8;
const ROWS = 8;
export const MAX_DIAMETER = 400;

/** Pixels per second. */
const DRIFT = { x: -16, y: -7 };
/** Over this distance from the rim, dots shrink away to nothing. */
const RIM = 62;
const HIGHLIGHT_SECONDS = 2.5;
const HIGHLIGHT_SCALE = 1.5;
const PUSH_RADIUS = 120;
const PUSH_DISTANCE = 15;
/** How near the pointer has to be to a dot's centre to highlight it. */
const REACH = 34;

export interface Point {
  x: number;
  y: number;
}

/** Where to draw a skill, relative to the centre. A skill waiting for its turn has scale 0. */
export interface Dot extends Point {
  scale: number;
}

interface Slot extends Point {
  /** 0 outside the rim, 1 well inside it. */
  edge: number;
  skill: number | null;
}

export interface StepOptions {
  diameter: number;
  /** Whether the lattice moves. */
  drift: boolean;
  /** Whether to move the highlight on by itself. */
  cycle: boolean;
  /** Relative to the centre. */
  pointer: Point | null;
  /** Whether dots ease into place or jump. */
  animate: boolean;
}

const wrap = (value: number, size: number) => ((value % size) + size) % size;

/**
 * A honeycomb that drifts forever. Its slots scroll through a circle, and each takes the longest-waiting
 * skill as it enters and gives it back as it leaves, so a skill is never in two places.
 */
export class Honeycomb {
  readonly dots: Dot[];
  /** The highlighted skill. */
  active: number | null = null;

  private readonly slots: Slot[] = Array.from({ length: COLUMNS * ROWS }, () => ({ x: 0, y: 0, edge: 0, skill: null }));
  private readonly waiting: number[];
  private readonly pushes: (Point & { grow: number })[];
  private readonly lastActive: number[];
  private turn = 0;
  private travelled = 0;
  private activeFor = 0;

  constructor(skillCount: number, diameter = MAX_DIAMETER) {
    const indices = Array.from({ length: skillCount }, (_, i) => i);
    this.waiting = [...indices];
    // Negative, so skills are first highlighted in the order they were given.
    this.lastActive = indices.map((i) => i - skillCount);
    this.dots = indices.map(() => ({ x: 0, y: 0, scale: 0 }));
    this.pushes = indices.map(() => ({ x: 0, y: 0, grow: 1 }));
    this.step(0, { diameter, drift: false, cycle: true, pointer: null, animate: false });
  }

  step(seconds: number, { diameter, drift, cycle, pointer, animate }: StepOptions) {
    if (drift) this.travelled += seconds;
    this.moveSlots(diameter / 2);
    this.updateHighlight(seconds, diameter / 2, cycle, pointer);
    this.placeDots(animate ? 1 - Math.pow(0.0005, seconds) : 1);
  }

  /** Highlights the next or previous fully visible skill, in the order the skills were given. */
  move(direction: 1 | -1) {
    const visible = this.slots
      .filter((slot) => slot.edge > 0.9 && slot.skill !== null)
      .map((slot) => slot.skill!)
      .sort((a, b) => (a - b) * direction);
    const next = visible.find((skill) => this.active === null || (skill - this.active) * direction > 0) ?? visible[0];
    if (next !== undefined) this.highlight(next);
  }

  private moveSlots(radius: number) {
    const width = COLUMNS * COLUMN_GAP;
    const height = ROWS * ROW_GAP;
    const entering: Slot[] = [];
    this.slots.forEach((slot, i) => {
      const row = Math.floor(i / COLUMNS);
      const x = (i % COLUMNS) * COLUMN_GAP + (row % 2 ? COLUMN_GAP / 2 : 0);
      slot.x = wrap(x + this.travelled * DRIFT.x, width) - width / 2;
      slot.y = wrap(row * ROW_GAP + ROW_GAP / 2 + this.travelled * DRIFT.y, height) - height / 2;
      const inside = Math.min(1, Math.max(0, (radius - Math.hypot(slot.x, slot.y)) / RIM));
      slot.edge = inside * inside * (3 - 2 * inside);
      if (slot.edge === 0 && slot.skill !== null) {
        this.waiting.push(slot.skill);
        slot.skill = null;
      } else if (slot.edge > 0 && slot.skill === null) {
        entering.push(slot);
      }
    });
    // Centre first, so the first skills given start in the middle.
    entering.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
    for (const slot of entering) slot.skill = this.waiting.shift() ?? null;
  }

  private updateHighlight(seconds: number, radius: number, cycle: boolean, pointer: Point | null) {
    if (pointer) {
      const distance = (slot: Slot) => Math.hypot(slot.x - pointer.x, slot.y - pointer.y);
      const near = this.slots.filter((slot) => slot.skill !== null && slot.edge > 0.5 && distance(slot) < REACH);
      if (near.length) this.highlight(near.reduce((a, b) => (distance(a) <= distance(b) ? a : b)).skill!);
      return;
    }
    const current = this.activeSlot();
    if (cycle) this.activeFor += seconds;
    // Move on when its time is up, or before it shrinks away at the rim.
    if (current && current.edge >= 0.8 && !(cycle && this.activeFor > HIGHLIGHT_SECONDS)) return;
    const candidates = this.slots
      .filter((slot) => slot.skill !== null && slot.skill !== this.active && slot.edge > 0.97 && Math.abs(slot.x) < radius * 0.65)
      .map((slot) => slot.skill!);
    if (candidates.length) this.highlight(candidates.reduce((a, b) => (this.lastActive[a] <= this.lastActive[b] ? a : b)));
  }

  private activeSlot() {
    return this.slots.find((slot) => slot.skill !== null && slot.skill === this.active);
  }

  private highlight(skill: number) {
    this.activeFor = 0;
    if (skill === this.active) return;
    this.active = skill;
    this.lastActive[skill] = ++this.turn;
  }

  private placeDots(ease: number) {
    const current = this.activeSlot();
    for (const dot of this.dots) dot.scale = 0;
    for (const slot of this.slots) {
      if (slot.skill === null) continue;
      const target = { x: 0, y: 0, grow: slot === current ? HIGHLIGHT_SCALE : 1 };
      if (current && slot !== current) {
        const distance = Math.hypot(slot.x - current.x, slot.y - current.y);
        const strength = Math.max(0, (PUSH_RADIUS - distance) / PUSH_RADIUS) * PUSH_DISTANCE;
        target.x = ((slot.x - current.x) / distance) * strength;
        target.y = ((slot.y - current.y) / distance) * strength;
      }
      const push = this.pushes[slot.skill];
      push.x += (target.x - push.x) * ease;
      push.y += (target.y - push.y) * ease;
      push.grow += (target.grow - push.grow) * ease;
      this.dots[slot.skill] = { x: slot.x + push.x, y: slot.y + push.y, scale: slot.edge * push.grow };
    }
  }
}
