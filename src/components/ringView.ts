import { createLens, wrap, type Lens } from '../lib/lens.ts';
import type { Member } from '../lib/members.ts';
import { angleOf, personAt, slotCount } from '../lib/slots.ts';
import {
  describePeople,
  drawRing,
  OVERHANG,
  readTheme,
  ringSize,
  UNITS,
  type Person,
  type Theme,
} from './drawRing.ts';

/** What the page tells the ring to show. */
export interface RingState {
  /** Everyone, in the order they go around the ring. It never changes. */
  ring: Member[];
  /** Whoever doesn't match the search is faded. */
  matches: boolean[];
  /** Index in `ring` of whoever is picked. */
  selected: number;
  onPick(index: number): void;
}

export interface RingView {
  update(state: RingState): void;
  /** Moves the magnifier to someone. */
  goTo(index: number): void;
  destroy(): void;
}

/** Where the pointer is, measured from the middle of the ring. */
interface Spot {
  angle: number;
  /** In the drawing's units. */
  distance: number;
  /** In pixels. */
  pixels: number;
}

/** The magnifier fades in just inside the circles, and out again past the names. Both in units. */
const FADE_INSIDE = 22;
const FADE_OUTSIDE = 42;
const NAMES_END = 95;
/** How magnified the ring has to be before pointing at someone picks them. */
const PICK_STRENGTH = 0.5;
/** Pointer speeds, in pixels per millisecond. Up to the first, the ring gives way. Past the second, it doesn't. */
const SLOW = 0.06;
const FAST = 0.36;
/** Dragging this far, in radians, lets go of someone held with a click. */
const DRAG = 0.12;
/** A finger this close to the circles turns the ring, in pixels. Farther away, it scrolls the page. */
const FINGER_ROOM = 13;
/** Time the ring takes to settle on someone after a finger lifts. Larger is slower. */
const SETTLE_MS = 60;
/** Pixels a finger can wander and still count as a tap. */
const TAP = 10;
/** Time the magnifier takes to grow and shrink. Larger is slower. */
const GROW_MS = 45;
/** Longest time one frame can account for, so nothing jumps after a pause. */
const MAX_FRAME_MS = 40;
/** Extra sharpness on very dense screens isn't worth the cost of drawing it. */
const MAX_PIXEL_RATIO = 3;

/** Goes from 0 to 1 with a gentle start and end. */
function smooth(value: number) {
  const x = Math.max(0, Math.min(1, value));
  return x * x * (3 - 2 * x);
}

/**
 * Brings the ring to life. The magnifier is always centred on the pointer, and
 * only works near the ring. Move slowly and the ring gives way underneath, so
 * the magnified names hold still and each one is easy to land on. Move quickly
 * and you travel around the ring at full speed.
 *
 * A finger on the circles turns the ring from wherever it lands, and always picks the
 * closest person. Lifting it settles the magnifier on them. Tapping a name picks it too.
 *
 * `area` is the ring's square and gets the pointer events. Only draws when
 * something changes. Returns null if the browser can't draw on a canvas.
 */
export function createRingView(
  area: HTMLElement,
  canvas: HTMLCanvasElement,
  initial: RingState,
): RingView | null {
  const context = canvas.getContext('2d');
  if (!context) return null;
  const ctx = context;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const hasMouse = matchMedia('(hover: hover)').matches;
  const count = initial.ring.length;
  const slots = slotCount(count);

  let state = initial;
  let theme: Theme;
  let people: Person[];

  /** Kept here as well as in `state`, which only catches up after React has rendered. */
  let selected = initial.selected;
  /** Angle on the ring at the centre of the magnifier. */
  let focus = angleOf(selected, count);
  /** How far the whole ring is turned. */
  let turn = 0;
  /** How strong the magnifier is and will be, from 0 to 1. Without a mouse there's no pointing, so it stays on. */
  let powerGoal = hasMouse ? 0 : 1;
  let power = powerGoal;
  let lens: Lens = createLens(slots, focus, power);

  let frame = 0;
  let lastFrameTime = 0;

  /** Where the magnifier is settling after a finger lifts. */
  let settling: number | null = null;

  /** The mouse is near the ring, or a finger is on the circles. */
  let following = false;
  /** Someone is held with a click, so moving the mouse doesn't pick anyone else. */
  let held = false;
  /** The mouse button is down, or a finger is turning the ring. */
  let pressed = false;
  let turning = false;
  let tapStart: { x: number; y: number } | null = null;
  let lastAngle = 0;
  let lastTime = 0;
  let speed = 0;

  /* Drawing */

  function draw() {
    if (!canvas.width) return;
    drawRing(ctx, theme, { people, matches: state.matches, selected, lens, turn });
  }

  function requestDraw() {
    frame ||= requestAnimationFrame(tick);
  }

  function tick(now: number) {
    frame = 0;
    const elapsed = Math.min(MAX_FRAME_MS, Math.max(4, now - lastFrameTime));
    lastFrameTime = now;
    const arrived = reducedMotion.matches || Math.abs(powerGoal - power) < 0.01;
    power = arrived ? powerGoal : power + (powerGoal - power) * (1 - Math.exp(-elapsed / GROW_MS));
    if (settling !== null) {
      const left = wrap(settling - focus);
      const there = reducedMotion.matches || Math.abs(left) < 0.002;
      focus = there ? settling : wrap(focus + left * (1 - Math.exp(-elapsed / SETTLE_MS)));
      if (there) settling = null;
    }
    lens = createLens(slots, focus, power);
    draw();
    if (!arrived || settling !== null) requestDraw();
  }

  /** Reads the colours and font, and measures the names again, for when the font arrives. */
  function refresh() {
    theme = readTheme(canvas);
    people = describePeople(ctx, theme, state.ring);
    requestDraw();
  }

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, MAX_PIXEL_RATIO);
    canvas.width = canvas.clientWidth * ratio;
    canvas.height = canvas.clientHeight * ratio;
    const scale = canvas.width / (UNITS + 2 * OVERHANG);
    ctx.setTransform(scale, 0, 0, scale, OVERHANG * scale, OVERHANG * scale);
    // Resizing clears the canvas, so draw now instead of waiting for the next frame.
    draw();
  }

  /* Pointing */

  function locate(event: PointerEvent): Spot {
    const box = area.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    const pixels = Math.hypot(x, y);
    return { angle: Math.atan2(x, -y), pixels, distance: (pixels / box.width) * UNITS };
  }

  /** How strongly the ring reacts to a pointer: 1 on the circles and names, fading to 0 on either side. */
  function strengthAt({ distance }: Spot) {
    const { ring, circle } = ringSize(slots);
    const inner = ring - circle - 4;
    const outer = ring + circle + NAMES_END;
    if (distance < inner) return smooth(1 - (inner - distance) / FADE_INSIDE);
    if (distance > outer) return smooth(1 - (distance - outer) / FADE_OUTSIDE);
    return 1;
  }

  /** Whether a finger is on the circles, or close enough to have aimed for them. */
  function isOnCircles({ pixels, distance }: Spot) {
    const { ring, circle } = ringSize(slots);
    const unit = distance ? pixels / distance : 1;
    return Math.abs(distance - ring) * unit < circle * unit + FINGER_ROOM;
  }

  function pick(index: number | null) {
    if (index === null || index === selected) return;
    selected = index;
    state.onPick(index);
  }

  /** Lets the ring settle. Whoever was picked stays picked, so the link in the middle can be reached. */
  function letGo() {
    following = false;
    if (held || !powerGoal) return;
    powerGoal = 0;
    requestDraw();
  }

  /** Moves the magnifier to the pointer. `jump` goes to whoever is there, instead of moving from the last spot. */
  function follow(event: PointerEvent, jump = false) {
    const spot = locate(event);
    const strength = pressed ? 1 : strengthAt(spot);
    if (!strength) return letGo();
    settling = null;

    if (jump || !following) {
      // Coming back somewhere else, the magnifier grows there instead of sliding over.
      if (!following && Math.abs(wrap(spot.angle - turn - focus)) > 0.2 && !jump) {
        lens = createLens(slots, focus, (power = 0));
      }
      focus = lens.back(spot.angle - turn);
      speed = 0;
    } else {
      const moved = wrap(spot.angle - lastAngle);
      const elapsed = Math.max(1, event.timeStamp - lastTime);
      speed = speed * 0.7 + ((Math.abs(moved) * spot.pixels) / elapsed) * 0.3;
      const slowest = 1 / lens.zoom(focus);
      focus += moved * (slowest + (1 - slowest) * smooth((speed - SLOW) / (FAST - SLOW)));
    }
    focus = wrap(focus);
    turn = wrap(spot.angle - focus);
    following = true;
    lastAngle = spot.angle;
    lastTime = event.timeStamp;
    powerGoal = strength;
    if (event.pointerType !== 'mouse') pick(personAt(focus, count, Infinity));
    else if (strength > PICK_STRENGTH) pick(personAt(focus, count));
    requestDraw();
  }

  /** A click holds whoever is under the mouse. Clicking them again lets go, and clicking someone else holds them instead. */
  function onMouseDown(event: PointerEvent) {
    pressed = true;
    lastAngle = locate(event).angle;
    lastTime = event.timeStamp;
    area.setPointerCapture(event.pointerId);
    if (!held) {
      follow(event);
      held = true;
      return;
    }
    const index = personAt(lens.back(lastAngle - turn), count);
    if (index === selected) {
      held = false;
      follow(event, true);
    } else {
      pick(index);
      requestDraw();
    }
  }

  function onPointerDown(event: PointerEvent) {
    const spot = locate(event);
    if ((event.target as Element).closest('a') || !strengthAt(spot)) return;
    if (event.pointerType === 'mouse') return onMouseDown(event);

    turning = isOnCircles(spot);
    if (turning) {
      pressed = true;
      area.setPointerCapture(event.pointerId);
      follow(event, true);
    } else {
      tapStart = { x: event.clientX, y: event.clientY };
    }
  }

  function onPointerMove(event: PointerEvent) {
    if (pressed && held && Math.abs(wrap(locate(event).angle - lastAngle)) > DRAG) held = false;
    if (!held && (pressed || event.pointerType === 'mouse')) follow(event);
  }

  function onPointerUp(event: PointerEvent) {
    const tapped =
      tapStart && Math.hypot(event.clientX - tapStart.x, event.clientY - tapStart.y) < TAP;
    if (tapped) follow(event, true);
    if (tapped || turning) settle();
    if (event.pointerType !== 'mouse') following = false;
    stopPressing();
  }

  function settle() {
    settling = angleOf(selected, count);
    requestDraw();
  }

  function onPointerCancel() {
    if (turning) settle();
    following = false;
    stopPressing();
  }

  function stopPressing() {
    pressed = turning = false;
    tapStart = null;
  }

  function onPointerLeave(event: PointerEvent) {
    if (pressed || event.pointerType !== 'mouse') return;
    held = false;
    letGo();
  }

  /** A finger on the circles turns the ring. Anywhere else, it scrolls the page. */
  function onTouchStart(event: TouchEvent) {
    if (turning) event.preventDefault();
  }

  area.addEventListener('pointerdown', onPointerDown);
  area.addEventListener('pointermove', onPointerMove);
  area.addEventListener('pointerup', onPointerUp);
  area.addEventListener('pointercancel', onPointerCancel);
  area.addEventListener('pointerleave', onPointerLeave);
  area.addEventListener('touchstart', onTouchStart, { passive: false });

  refresh();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);

  // A canvas doesn't redraw itself when a font arrives. If one fails, the fallback font is drawn.
  let destroyed = false;
  const redrawWithFonts = () => {
    if (!destroyed) refresh();
  };
  const everyName = state.ring.map(({ name }) => name).join('');
  Promise.all(
    [500, 700].map((weight) =>
      document.fonts.load(
        `${weight} 18px ${getComputedStyle(document.body).fontFamily}`,
        everyName,
      ),
    ),
  ).then(redrawWithFonts, redrawWithFonts);

  return {
    update(next) {
      state = next;
      requestDraw();
    },
    goTo(index) {
      selected = index;
      settling = null;
      focus = angleOf(index, count);
      powerGoal = 1;
      following = false;
      requestDraw();
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      area.removeEventListener('pointerdown', onPointerDown);
      area.removeEventListener('pointermove', onPointerMove);
      area.removeEventListener('pointerup', onPointerUp);
      area.removeEventListener('pointercancel', onPointerCancel);
      area.removeEventListener('pointerleave', onPointerLeave);
      area.removeEventListener('touchstart', onTouchStart);
    },
  };
}
