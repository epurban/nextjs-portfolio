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
 * A honeycomb that drifts forever. Its slots scroll through a circle, and each takes a waiting skill as it
 * enters and gives it back as it leaves, so a skill is never in two places. Skills are highlighted in the
 * order they were given, so a slot takes one whose turn comes while the slot is clearly visible.
 */
export class Honeycomb {
  readonly dots: Dot[];
  /** The highlighted skill. */
  active: number | null = null;

  private readonly slots: Slot[] = Array.from({ length: COLUMNS * ROWS }, () => ({ x: 0, y: 0, edge: 0, skill: null }));
  private readonly waiting: number[];
  private readonly pushes: (Point & { grow: number })[];
  private readonly lastActive: number[];
  private radius = 0;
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
    this.radius = diameter / 2;
    this.moveSlots();
    this.updateHighlight(seconds, drift, cycle, pointer);
    this.placeDots(animate ? 1 - Math.pow(0.0005, seconds) : 1);
  }

  /** Highlights the next or previous skill in the order they were given, bringing it in if it can't be seen. */
  move(direction: 1 | -1) {
    if (this.active !== null) this.bringIn(wrap(this.active + direction, this.dots.length));
  }

  private moveSlots() {
    const width = COLUMNS * COLUMN_GAP;
    const height = ROWS * ROW_GAP;
    const entering: Slot[] = [];
    this.slots.forEach((slot, i) => {
      const row = Math.floor(i / COLUMNS);
      const x = (i % COLUMNS) * COLUMN_GAP + (row % 2 ? COLUMN_GAP / 2 : 0);
      slot.x = wrap(x + this.travelled * DRIFT.x, width) - width / 2;
      slot.y = wrap(row * ROW_GAP + ROW_GAP / 2 + this.travelled * DRIFT.y, height) - height / 2;
      const inside = Math.min(1, Math.max(0, (this.radius - Math.hypot(slot.x, slot.y)) / RIM));
      slot.edge = inside * inside * (3 - 2 * inside);
      if (slot.edge === 0 && slot.skill !== null) {
        this.waiting.push(slot.skill);
        slot.skill = null;
      } else if (slot.edge > 0 && slot.skill === null) {
        entering.push(slot);
      }
    });
    if (!entering.length) return;
    // Centre first, so the first skill given starts in the middle.
    entering.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
    const turns = this.dots.map((_, skill) => skill).sort((a, b) => this.lastActive[a] - this.lastActive[b]);
    const untilNextTurn = this.active === null ? 0 : HIGHLIGHT_SECONDS - this.activeFor;
    this.waiting.sort((a, b) => turns.indexOf(a) - turns.indexOf(b));
    for (const slot of entering) {
      const fits = this.waiting.findIndex((skill) => this.isClear(slot, untilNextTurn + turns.indexOf(skill) * HIGHLIGHT_SECONDS));
      // If none fits, take the one needed last.
      slot.skill = this.waiting.splice(fits, 1)[0] ?? null;
    }
  }

  /** Whether a slot will be clearly visible for a whole turn that starts after this many seconds of drifting. */
  private isClear(slot: Slot, delay: number) {
    return [delay, delay + HIGHLIGHT_SECONDS].every((seconds) => {
      const x = slot.x + seconds * DRIFT.x;
      return Math.abs(x) < this.radius * 0.65 && Math.hypot(x, slot.y + seconds * DRIFT.y) < this.radius - RIM * 0.9;
    });
  }

  private updateHighlight(seconds: number, drift: boolean, cycle: boolean, pointer: Point | null) {
    if (pointer) {
      const distance = (slot: Slot) => Math.hypot(slot.x - pointer.x, slot.y - pointer.y);
      const near = this.slots.filter((slot) => slot.skill !== null && slot.edge > 0.5 && distance(slot) < REACH);
      if (near.length) this.highlight(near.reduce((a, b) => (distance(a) <= distance(b) ? a : b)).skill!);
      return;
    }
    const current = this.activeSlot();
    if (current && !cycle) return;
    this.activeFor += seconds;
    // Move on when its time is up, or before it shrinks away at the rim.
    if (current && current.edge >= 0.8 && this.activeFor <= HIGHLIGHT_SECONDS) return;
    this.bringIn(this.lastActive.indexOf(Math.min(...this.lastActive)), drift);
  }

  /** Highlights any skill. One that can't be seen clearly swaps places with the clear one needed last. */
  private bringIn(skill: number, drift = false) {
    const from = this.slots.find((slot) => slot.skill === skill);
    if (!from || (drift ? !this.isClear(from, 0) : from.edge <= 0.9)) {
      const clear = this.slots.filter((slot) => slot.skill !== null && slot.skill !== this.active && this.isClear(slot, 0));
      if (clear.length) {
        const to = clear.reduce((a, b) => (this.lastActive[a.skill!] >= this.lastActive[b.skill!] ? a : b));
        if (from) from.skill = to.skill;
        else this.waiting[this.waiting.indexOf(skill)] = to.skill!;
        to.skill = skill;
        this.pushes[skill].grow = 0;
      }
    }
    this.highlight(skill);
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
