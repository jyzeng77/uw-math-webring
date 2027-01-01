import { createLabels, updateLabels } from '../lib/labels.ts';
import { createLens, wrap, type Lens } from '../lib/lens.ts';
import { mod, TAU } from '../lib/loop.ts';
import type { Member } from '../lib/members.ts';
import { angleOf, personAt, slotCount } from '../lib/slots.ts';
import {
  circleAngles,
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
  /** `byItself` is true while the ring shows that it can be used, and nobody has touched it. */
  onPick(index: number, byItself: boolean): void;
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
/** A finger this close to the circles moves the magnifier, in pixels. Farther away, moving up or down scrolls the page. */
const FINGER_ROOM = 13;
/** Moving slowly, a finger always has at least this many pixels for each person. */
const FINGER_STEP = 8;
/** Too close to the middle, a tiny movement would be a whole turn. In pixels. */
const FINGER_LEAST_RADIUS = 25;
/** A flick keeps the magnifier moving. Speeds are in radians per millisecond. */
const COAST_MS = 300;
const FASTEST_COAST = 0.02;
const SLOWEST_COAST = 0.0006;
/** A finger that stops for this long before lifting isn't flicking. */
const FLICK_MS = 80;
/** Time the magnifier takes to reach a finger that just landed. Larger is slower. */
const GLIDE_MS = 45;
/** Time the magnifier takes to settle on someone. Larger is slower. */
const SETTLE_MS = 80;
/** The short movement that shows the ring can be used: how long it takes, and how far it goes at least, in radians. */
const DEMO_MS = 1800;
const DEMO_REACH = 0.7;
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
 * By touch, the magnifier glides to wherever a finger lands on the circles, then moves
 * around the ring with it. It coasts after a flick, then settles on the closest person.
 * Tapping someone moves it to them.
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
  const labels = createLabels(circleAngles(slots, lens, turn));

  let frame = 0;
  let lastFrameTime = 0;

  /** How far the magnifier still is from a finger that just landed. It closes the gap quickly. */
  let lag = 0;
  /** How fast the magnifier is moving after a flick. */
  let coast = 0;
  /** Where on the ring the magnifier is settling. */
  let settling: number | null = null;
  /** When the demonstration started, the angle it goes back to, and how far it goes. */
  let demo: { start: number; home: number; reach: number } | null = null;

  /** The mouse is near the ring, so the magnifier is following it. */
  let following = false;
  /** Someone is held with a click, so moving the mouse doesn't pick anyone else. */
  let held = false;
  /** The mouse button is down. */
  let pressed = false;
  /** A finger is moving the magnifier. */
  let dragging = false;
  let tapStart: { x: number; y: number } | null = null;
  let lastAngle = 0;
  let lastTime = 0;
  let speed = 0;
  /** How fast a finger is moving the magnifier, in case it lets go. */
  let flick = 0;

  /* Drawing */

  function draw() {
    if (!canvas.width) return;
    drawRing(ctx, theme, {
      people,
      matches: state.matches,
      selected,
      lens,
      turn,
      labels,
    });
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
    const moving = moveByItself(now, elapsed);
    lens = createLens(slots, focus, power);
    const fading = updateLabels(
      labels,
      circleAngles(slots, lens, turn),
      reducedMotion.matches ? Infinity : elapsed,
    );
    draw();
    if (!arrived || moving || fading) requestDraw();
  }

  /** Everything the ring does without a pointer. Returns whether there's more to come. */
  function moveByItself(now: number, elapsed: number) {
    if (demo) {
      demo.start ||= now;
      const time = Math.min(1, (now - demo.start) / DEMO_MS);
      // Out and back, picking people on the way, just like a pointer moving around the ring.
      focus = wrap(demo.home + demo.reach * Math.sin(Math.PI * time) ** 2);
      pick(personAt(focus, count, hasMouse ? undefined : Infinity), true);
      if (time < 1) return true;
      demo = null;
      if (hasMouse) powerGoal = 0;
      return hasMouse;
    }
    if (lag) {
      const left =
        reducedMotion.matches || Math.abs(lag) < 0.002 ? 0 : lag * Math.exp(-elapsed / GLIDE_MS);
      focus = wrap(focus + left - lag);
      lag = left;
    }
    if (coast) {
      focus = wrap(focus + coast * elapsed);
      coast *= Math.exp(-elapsed / COAST_MS);
      pick(personAt(focus - lag, count, Infinity));
      if (Math.abs(coast) < SLOWEST_COAST) settle();
      return true;
    }
    if (settling !== null) {
      const left = wrap(settling - focus);
      const there = reducedMotion.matches || Math.abs(left) < 0.002;
      focus = there ? settling : wrap(focus + left * (1 - Math.exp(-elapsed / SETTLE_MS)));
      if (there) settling = null;
      return !there;
    }
    return lag !== 0;
  }

  /** Stops anything the ring is doing by itself. */
  function stopMoving() {
    demo = null;
    settling = null;
    lag = coast = 0;
  }

  /** Brings the magnifier to whoever is picked. */
  function settle() {
    stopMoving();
    settling = angleOf(selected, count);
    powerGoal = 1;
    requestDraw();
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

  function pick(index: number | null, byItself = false) {
    if (index === null || index === selected) return;
    selected = index;
    state.onPick(index, byItself);
  }

  /** Lets the ring settle. Whoever was picked stays picked, so the link in the middle can be reached. */
  function letGo() {
    following = false;
    if (held || demo || !powerGoal) return;
    powerGoal = 0;
    requestDraw();
  }

  /** Moves the magnifier to the pointer. `jump` goes to whoever is there, instead of moving from the last spot. */
  function follow(event: PointerEvent, jump = false) {
    const spot = locate(event);
    const strength = pressed ? 1 : strengthAt(spot);
    if (!strength) return letGo();
    stopMoving();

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
    if (strength > PICK_STRENGTH) pick(personAt(focus, count));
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
    const onLink = (event.target as Element).closest('a') !== null;
    if (event.pointerType === 'mouse') {
      if (!onLink && strengthAt(spot)) onMouseDown(event);
      return;
    }

    // A long link can reach over the circles, where a finger should still move the magnifier.
    const { ring, circle } = ringSize(slots);
    if (!event.isPrimary || !strengthAt(spot) || (onLink && spot.distance < ring - circle)) return;
    tapStart = { x: event.clientX, y: event.clientY };
    if (isOnCircles(spot)) grab(event);
  }

  /* Touch */

  function grab(event: PointerEvent) {
    stopMoving();
    dragging = true;
    area.setPointerCapture(event.pointerId);
    powerGoal = 1;
    lastAngle = locate(event).angle;
    lastTime = event.timeStamp;
    speed = flick = 0;
    lag = wrap(focus - lens.back(lastAngle - turn));
    pick(personAt(focus - lag, count, Infinity));
    requestDraw();
  }

  /**
   * The magnifier stays with the finger. Only when it's crowded do slow movements go past
   * fewer people, with the ring dragging to make up for it, so it's possible to land on one person.
   */
  function dragWith(event: PointerEvent) {
    const { angle, pixels } = locate(event);
    const moved = pixels < FINGER_LEAST_RADIUS ? 0 : wrap(angle - lastAngle);
    const elapsed = Math.max(1, event.timeStamp - lastTime);
    speed = speed * 0.7 + ((Math.abs(moved) * pixels) / elapsed) * 0.3;
    const least = Math.min(1, ((TAU / slots) * pixels) / FINGER_STEP);
    const passed = moved * (least + (1 - least) * smooth((speed - SLOW) / (FAST - SLOW)));
    flick = flick * 0.6 + (passed / elapsed) * 0.4;
    lastAngle = angle;
    lastTime = event.timeStamp;
    focus = wrap(focus + passed);
    turn = wrap(turn + moved - passed);
    pick(personAt(focus - lag, count, Infinity));
    requestDraw();
  }

  /** Lets go of the magnifier, which coasts if it was flicked. */
  function release(event: PointerEvent) {
    const flicked = event.timeStamp - lastTime < FLICK_MS && Math.abs(flick) > SLOWEST_COAST;
    if (!flicked || reducedMotion.matches) return settle();
    coast = Math.max(-FASTEST_COAST, Math.min(FASTEST_COAST, flick));
    requestDraw();
  }

  /** Whether a finger has stayed in one place since it came down. */
  function isTap(event: PointerEvent) {
    return (
      tapStart !== null && Math.hypot(event.clientX - tapStart.x, event.clientY - tapStart.y) < TAP
    );
  }

  function onPointerMove(event: PointerEvent) {
    if (event.pointerType !== 'mouse') {
      if (!event.isPrimary) return;
      if (dragging) return dragWith(event);
      // Beside the circles, up and down scrolls the page, but sideways can still move the magnifier.
      if (!tapStart || isTap(event)) return;
      const sideways = Math.abs(event.clientX - tapStart.x) > Math.abs(event.clientY - tapStart.y);
      if (sideways) grab(event);
      return;
    }
    if (pressed && held && Math.abs(wrap(locate(event).angle - lastAngle)) > DRAG) held = false;
    if (!held) follow(event);
  }

  function onPointerUp(event: PointerEvent) {
    if (event.pointerType !== 'mouse') {
      if (!event.isPrimary) return;
      if (isTap(event)) {
        if (!dragging) pick(personAt(lens.back(locate(event).angle - turn), count, Infinity));
        settle();
      } else if (dragging) {
        release(event);
      }
    }
    stopPressing();
  }

  function onPointerCancel() {
    if (dragging) settle();
    following = false;
    stopPressing();
  }

  function stopPressing() {
    pressed = dragging = false;
    tapStart = null;
  }

  function onPointerLeave(event: PointerEvent) {
    if (pressed || event.pointerType !== 'mouse') return;
    held = false;
    letGo();
  }

  /** Keeps the page still while a finger moves the magnifier. */
  function onTouch(event: TouchEvent) {
    if (dragging && event.cancelable) event.preventDefault();
  }

  area.addEventListener('pointerdown', onPointerDown);
  area.addEventListener('pointermove', onPointerMove);
  area.addEventListener('pointerup', onPointerUp);
  area.addEventListener('pointercancel', onPointerCancel);
  area.addEventListener('pointerleave', onPointerLeave);
  area.addEventListener('touchstart', onTouch, { passive: false });
  area.addEventListener('touchmove', onTouch, { passive: false });

  refresh();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);

  // Once most of the ring is in view, it moves a little to show that it can.
  const demoObserver = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      demoObserver.disconnect();
      if (reducedMotion.matches || following || dragging || coast || settling !== null) return;
      // Far enough to reach someone else, even with only a few people.
      const next = count > 1 ? mod(angleOf((selected + 1) % count, count) - focus, TAU) : 0;
      demo = { start: 0, home: focus, reach: Math.max(DEMO_REACH, next) };
      powerGoal = 1;
      requestDraw();
    },
    { threshold: 0.6 },
  );
  demoObserver.observe(area);

  // A canvas doesn't redraw itself when a font arrives. If one fails, the fallback font is drawn.
  let destroyed = false;
  const redrawWithFonts = () => {
    if (!destroyed) refresh();
  };
  const everyName = `${state.ring.map(({ name }) => name).join('')}…`;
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
      following = false;
      if (!hasMouse) return settle();
      stopMoving();
      focus = angleOf(index, count);
      powerGoal = 1;
      requestDraw();
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      demoObserver.disconnect();
      area.removeEventListener('pointerdown', onPointerDown);
      area.removeEventListener('pointermove', onPointerMove);
      area.removeEventListener('pointerup', onPointerUp);
      area.removeEventListener('pointercancel', onPointerCancel);
      area.removeEventListener('pointerleave', onPointerLeave);
      area.removeEventListener('touchstart', onTouch);
      area.removeEventListener('touchmove', onTouch);
    },
  };
}
