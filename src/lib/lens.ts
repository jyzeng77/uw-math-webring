import { TAU } from './loop.ts';

/**
 * The magnifier. It spreads out the people near `focus` and squeezes the rest
 * slightly, so the ring never changes size. The magnifying is strongest at the
 * centre and tapers off on both sides. It does so in a wide curve like the macOS Dock,
 * or if `peaked`, in a peak that only whoever is at the centre sticks out of.
 *
 * Circles sit at evenly spaced angles, in radians. `count` is how many there are. `out` turns one of those into
 * the angle it appears at, and `back` does the reverse.
 */
export interface Lens {
  out(angle: number): number;
  back(angle: number): number;
  /** How much a person stands out, from 0 (not at all) to 1 (at the centre). */
  swell(angle: number): number;
  /** How many times more room a person gets than without the lens. */
  zoom(angle: number): number;
}

/** Room each person gets at the centre of the lens. */
const ROOMY = 0.112;
/** Small rings have room already, but the centre still gets this many times more, so they feel the same to use. */
const LEAST_ZOOM = 1.5;
/** The lens moves people this far to either side. Beyond it, nothing changes. */
const EDGE = 1.6;
const STEPS = 400;
/** How much of the peak is the eased sides. The rest is only for whoever is at the centre. */
const SIDES = 0.64;

/** The same angle, between -π and π. */
export const wrap = (angle: number) => angle - TAU * Math.round(angle / TAU);

/** Smallest number of people on each side that stand out. More people need a wider lens. */
function halfWidth(count: number) {
  const gap = TAU / count;
  if (count > 200) return 3.9 * gap;
  if (count > 60) return 2.7 * gap;
  return 1.7 * gap;
}

/** `power` runs from 0, where the lens does nothing, to 1. */
export function createLens(count: number, focus: number, power: number, peaked = false): Lens {
  const peak = 1 + (Math.max(LEAST_ZOOM, ROOMY / (TAU / count)) - 1) * power;
  const width = halfWidth(count);

  const bump = (distance: number) =>
    distance < 2 * width ? (1 + Math.cos((Math.PI * distance) / 2 / width)) / 2 : 0;
  // The room given to people in the lens is taken evenly from the ones beside it.
  const squeeze = ((peak - 1) * width) / (EDGE / 2);

  // table[i] is where someone `i` steps from the centre appears.
  const step = EDGE / STEPS;
  const table = [0];
  for (let i = 1; i <= STEPS; i++) {
    const distance = (i - 0.5) * step;
    const room =
      1 + (peak - 1) * bump(distance) - squeeze * Math.sin((Math.PI * distance) / EDGE) ** 2;
    table.push(table[i - 1] + room * step);
  }
  // Rounding leaves the end slightly off, so stretch it to meet the rest of the ring.
  const stretch = EDGE / table[STEPS];
  for (let i = 0; i <= STEPS; i++) table[i] *= stretch;

  function out(angle: number) {
    const offset = wrap(angle - focus);
    const distance = Math.abs(offset);
    if (distance >= EDGE) return angle;
    const position = distance / step;
    const i = Math.min(STEPS - 1, Math.floor(position));
    const moved = table[i] + (position - i) * (table[i + 1] - table[i]);
    return angle - offset + Math.sign(offset) * moved;
  }

  function back(angle: number) {
    const offset = wrap(angle - focus);
    const distance = Math.abs(offset);
    if (distance >= EDGE) return angle;
    let low = 0;
    let high = STEPS;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (table[middle] > distance) high = middle;
      else low = middle;
    }
    const moved = (low + (distance - table[low]) / (table[high] - table[low])) * step;
    return angle - offset + Math.sign(offset) * moved;
  }

  const near = (angle: number) => bump(Math.abs(wrap(angle - focus)));
  /** From 1 at the centre to 0 one person away. */
  const tip = (distance: number) =>
    distance < TAU / count ? (1 + Math.cos((distance * count) / 2)) / 2 : 0;
  function swell(angle: number) {
    if (!peaked) return power * near(angle);
    const distance = Math.abs(wrap(angle - focus));
    const side = Math.max(0, 1 - distance / (2 * width)) ** 1.7;
    return power * (SIDES * side + (1 - SIDES) * tip(distance));
  }
  return {
    out,
    back,
    swell,
    zoom: (angle) => 1 + (peak - 1) * near(angle),
  };
}
