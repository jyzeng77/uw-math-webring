import type { Loop } from '../lib/loop.ts';
import { drawRing, readTheme, type Point } from './drawRing.ts';

/** What the page tells the loop to show. */
export interface RingState {
  loop: Loop;
  /** Where the marker is heading, counted in steps. It may run past the ends. */
  goal: number;
  /** Points that do not match the search are faded. */
  matches: boolean[];
  onPick(index: number): void;
}

export interface RingView {
  /** Shows new state, moving the marker if the goal changed. */
  update(state: RingState): void;
  /** Undoes any dragging, so the marker faces the viewer again. */
  faceFront(): void;
  destroy(): void;
}

/** How far the marker sits to one side when the loop is at rest, in radians. */
const REST_TURN = 0.35;
/** Radians the loop turns for each pixel dragged. */
const TURN_PER_PIXEL = 0.009;
/** Pixels the pointer can wander and still count as a click. */
const CLICK_SLOP = 6;
/** How close a click must be to a point to pick it, in pixels. */
const PICK_DISTANCE = 26;
/** Time constant of the easing. Larger is slower. */
const EASE_MS = 170;
/** Longest time one frame can account for, so the loop doesn't jump after a pause. */
const MAX_FRAME_MS = 50;
/** Differences smaller than this count as having arrived. */
const SETTLED = 0.003;
/** Extra sharpness on very dense screens isn't worth the cost of drawing it. */
const MAX_PIXEL_RATIO = 2.5;

/**
 * Brings a canvas to life: eases the marker and the loop towards where they
 * should be, and handles dragging, clicking and resizing. Only draws when
 * something changes. Returns null if the browser can't draw on a canvas.
 */
export function createRingView(canvas: HTMLCanvasElement, initial: RingState): RingView | null {
  const context = canvas.getContext('2d');
  if (!context) return null;
  const ctx = context;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const darkMode = matchMedia('(prefers-color-scheme: dark)');

  let state = initial;
  let width = 0;
  let height = 0;
  let onScreen = true;

  /** Where the marker is now, on its way to `state.goal`. */
  let marker = state.goal;
  /** How far the loop is turned now, on its way to `turnGoal`. */
  let turn = REST_TURN;
  let turnGoal = REST_TURN;

  let frame = 0;
  let lastFrameTime = 0;
  /** Where each member was last drawn, for working out what was clicked. */
  let points: Point[] = [];
  let drag: { startX: number; startTurn: number; moved: boolean } | null = null;

  function draw() {
    if (!width || !state.loop.ring.length) return;
    points = drawRing(ctx, readTheme(canvas), {
      width,
      height,
      loop: state.loop,
      matches: state.matches,
      marker,
      turn,
    });
  }

  function requestDraw() {
    frame ||= requestAnimationFrame(tick);
  }

  function tick(now: number) {
    frame = 0;
    const elapsed = Math.min(MAX_FRAME_MS, now - lastFrameTime);
    lastFrameTime = now;
    const ease = reducedMotion.matches ? 1 : 1 - Math.exp(-elapsed / EASE_MS);
    let moving = false;

    if (Math.abs(state.goal - marker) > SETTLED) {
      marker += (state.goal - marker) * ease;
      moving = true;
    } else {
      marker = state.goal;
    }
    if (!drag && Math.abs(turnGoal - turn) > SETTLED) {
      turn += (turnGoal - turn) * ease;
      moving = true;
    }

    draw();
    if (moving && onScreen) requestDraw();
  }

  function faceFront() {
    turnGoal = REST_TURN;
    requestDraw();
  }

  /** The member at a spot on the canvas, or undefined if there is no one near it. */
  function memberAt(x: number, y: number): number | undefined {
    const [nearest] = points
      .map((point, index) => ({
        index,
        // Slightly prefer points on the near side of the loop.
        distance: Math.hypot(point.x - x, point.y - y) - point.depth * 2,
      }))
      .sort((a, b) => a.distance - b.distance);
    return nearest?.distance < PICK_DISTANCE ? nearest.index : undefined;
  }

  function onPointerDown(event: PointerEvent) {
    drag = { startX: event.clientX, startTurn: turn, moved: false };
    canvas.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: PointerEvent) {
    if (!drag) return;
    const distance = event.clientX - drag.startX;
    if (Math.abs(distance) > CLICK_SLOP) drag.moved = true;
    if (!drag.moved) return;
    turn = turnGoal = drag.startTurn - distance * TURN_PER_PIXEL;
    requestDraw();
  }

  function onPointerUp(event: PointerEvent) {
    if (drag && !drag.moved) {
      const box = canvas.getBoundingClientRect();
      const index = memberAt(event.clientX - box.left, event.clientY - box.top);
      if (index !== undefined) state.onPick(index);
    }
    drag = null;
  }

  function onPointerCancel() {
    drag = null;
  }

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, MAX_PIXEL_RATIO);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    // Resizing clears the canvas, so draw now instead of waiting for the next frame.
    draw();
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerCancel);
  darkMode.addEventListener('change', requestDraw);

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const screenObserver = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) requestDraw();
  });
  screenObserver.observe(canvas);

  // A canvas doesn't redraw itself when a font arrives. If one fails, the fallback font is drawn.
  let destroyed = false;
  const redrawWithFonts = () => {
    if (!destroyed) requestDraw();
  };
  Promise.all([document.fonts.load('500 18px Jost'), document.fonts.load('14px Jost')]).then(
    redrawWithFonts,
    redrawWithFonts,
  );

  return {
    update(next) {
      state = next;
      requestDraw();
    },
    faceFront,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      screenObserver.disconnect();
      darkMode.removeEventListener('change', requestDraw);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerCancel);
    },
  };
}
