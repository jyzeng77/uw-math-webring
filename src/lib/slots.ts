import { wrap } from './lens.ts';
import { mod, TAU } from './loop.ts';

/**
 * Where people go around the drawing of the ring. It always has at least
 * FEWEST_SLOTS circles, evenly spaced, so it looks whole from the first member.
 * People are spread out among them, and the rest are drawn as empty.
 */

const FEWEST_SLOTS = 36;
/** Pointing within this many slots of someone picks them. */
const PICK_REACH = 1;

export const slotCount = (people: number) => Math.max(FEWEST_SLOTS, people);

/** The slot of the person at `index`. */
export const slotOf = (index: number, people: number) =>
  Math.round((index * slotCount(people)) / people);

/** The angle of the person at `index`, in radians. */
export const angleOf = (index: number, people: number) =>
  (slotOf(index, people) * TAU) / slotCount(people);

/**
 * Index of the person at an angle, or null if there are only empty circles within
 * `reach` slots of it. Fingers are less exact than a mouse, so they use a `reach` of Infinity,
 * which always finds the closest person.
 */
export function personAt(angle: number, people: number, reach = PICK_REACH): number | null {
  const slot = (mod(angle, TAU) / TAU) * slotCount(people);
  const near = Math.round((slot * people) / slotCount(people));
  let closest: number | null = null;
  let smallest = (reach * TAU) / slotCount(people);
  for (const candidate of [near - 1, near, near + 1]) {
    const index = mod(candidate, people);
    const distance = Math.abs(wrap(angleOf(index, people) - angle));
    if (distance < smallest) {
      smallest = distance;
      closest = index;
    }
  }
  return closest;
}
