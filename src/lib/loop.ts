import type { Member } from './members.ts';

/**
 * The shape of the ring, and the only place that decides its order. The drawing
 * and the /next and /prev links both use it, so stepping along the pink line
 * always matches where the links go.
 *
 * Going around the loop once is TAU radians. Heights are in arbitrary units,
 * with zero at the "today" line: alumni above it, students below.
 */
export interface Loop {
  /** Members in ring order. Their index is the number shown on the site. */
  ring: Member[];
  /** Position of each member around the loop, in radians. Same order as `ring`. */
  angles: number[];
  /** Heights where the loop turns around, evenly spaced: a peak, a dip, a peak and so on. */
  turns: number[];
}

/** A member and the height they sit at. */
interface Placed {
  member: Member;
  height: number;
}

/** A member on a swing, which is the stretch of line from one turn to the next. */
interface OnSwing {
  member: Member;
  /** How far along the swing they are, from 0 to 1. */
  along: number;
}

export const TAU = 2 * Math.PI;

/** Remainder that is never negative, unlike `%`. */
export const mod = (a: number, n: number) => ((a % n) + n) % n;

export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

/** Steps from one index to another, going whichever way around is shorter. Negative is backwards. */
export function shortestSteps(from: number, to: number, count: number) {
  const ahead = mod(to - from, count);
  return ahead > count / 2 ? ahead - count : ahead;
}

/** With this many real members, the placeholders leave. */
const ENOUGH_REAL_MEMBERS = 5;

/** Who is in the ring now: active members, plus placeholders until there are enough real people. */
export function inRing(members: Member[]) {
  const active = members.filter((member) => member.active);
  const real = active.filter((member) => !member.sample);
  return real.length >= ENOUGH_REAL_MEMBERS ? real : active;
}

/** Latest class that has graduated. A year's class counts from July, whatever their term. */
export function lastGraduated(date: Date) {
  const july = 6; // Months count from zero.
  return date.getUTCMonth() < july ? date.getUTCFullYear() - 1 : date.getUTCFullYear();
}

/**
 * Height of a class: alumni above zero, students below. Each side starts half a
 * unit from the line. The powers squeeze far-off years closer together, so one
 * very early graduate doesn't flatten everyone else.
 */
export function yearHeight(year: number, graduated: number) {
  return year <= graduated
    ? 0.5 + (graduated - year) ** 0.62 * 0.42
    : -0.5 - (year - graduated - 1) ** 0.62 * 0.55;
}

/**
 * Arranges members on the loop.
 *
 * The loop swings between its oldest and newest members. Everyone else goes on
 * a swing at their own year, wherever there is most room, so the line stays
 * smooth and every point sits at the right height.
 *
 * The result depends only on who the members are and the date, never on the
 * order of the list. The browser and the server must agree on it.
 */
export function arrange(members: Member[], date = new Date()): Loop {
  if (!members.length) return { ring: [], angles: [], turns: [] };

  const placed = placeByYear(members, lastGraduated(date));
  if (placed.length === 1) {
    const [{ member, height }] = placed;
    return { ring: [member], angles: [0], turns: [height, height] };
  }

  const peaks = peakCount(placed.length);
  const highest = spread(placed.slice(0, peaks));
  const lowest = spread(placed.slice(-peaks));
  const corners = highest.flatMap((peak, i) => [peak, lowest[i]]);
  const swings = fillSwings(corners, placed.slice(peaks, -peaks));

  const ordered = swings.flatMap((swing, i) =>
    swing.map(({ member, along }) => ({ member, angle: ((i + along) * TAU) / corners.length })),
  );
  return {
    ring: ordered.map(({ member }) => member),
    angles: ordered.map(({ angle }) => angle),
    turns: corners.map(({ height }) => height),
  };
}

/** Gives everyone a height, highest first. Classmates fan out slightly around their year, so no two share one. */
function placeByYear(members: Member[], graduated: number): Placed[] {
  // IDs are unique, so breaking ties with them always gives the same order.
  const sorted = [...members].sort(
    (a, b) => a.graduationYear - b.graduationYear || (a.id < b.id ? -1 : 1),
  );
  return sorted
    .map((member) => {
      const classmates = sorted.filter((other) => other.graduationYear === member.graduationYear);
      const middle = (classmates.length - 1) / 2;
      const offset = (classmates.indexOf(member) - middle) / classmates.length;
      return { member, height: yearHeight(member.graduationYear, graduated) - offset * 0.24 };
    })
    .sort((a, b) => b.height - a.height);
}

/** How many times the loop goes up and down. More members need a longer line. */
function peakCount(members: number) {
  if (members < 8) return 1;
  if (members < 40) return 2;
  return 3;
}

/** Reorders a sorted list so that neighbouring peaks (or dips) differ gradually: 0, 2, 4, 5, 3, 1. */
function spread<T>(items: T[]) {
  const even = items.filter((_, i) => i % 2 === 0);
  const odd = items.filter((_, i) => i % 2 === 1);
  return [...even, ...odd.reverse()];
}

/**
 * Puts everyone on a swing, in order along it. Swing `i` runs from corner `i` to
 * the next corner and starts with corner `i`'s own member.
 */
function fillSwings(corners: Placed[], others: Placed[]): OnSwing[][] {
  const swings: OnSwing[][] = corners.map(({ member }) => [{ member, along: 0 }]);

  for (const { member, height } of others) {
    let best = { gap: -1, swing: 0, along: 0 };
    corners.forEach((from, swing) => {
      const to = corners[(swing + 1) % corners.length];
      const along = alongAt(from.height, to.height, height);
      // Room to the nearest person on this swing, or to the corner at its end.
      const gap = Math.min(
        1 - along,
        ...swings[swing].map((other) => Math.abs(other.along - along)),
      );
      // Ties go to the first swing. Rounding differs between browsers and the
      // server, so near-equal counts as a tie.
      if (gap > best.gap + 1e-9) best = { gap, swing, along };
    });
    swings[best.swing].push({ member, along: best.along });
  }

  return swings.map((swing) => swing.sort((a, b) => a.along - b.along));
}

/** Where a swing between two heights passes a third one, from 0 to 1. The reverse of `swingHeight`. */
function alongAt(from: number, to: number, height: number) {
  const drop = (from - height) / (from - to);
  return Math.acos(clamp(1 - 2 * drop, -1, 1)) / Math.PI;
}

/** Height partway along a swing. A cosine curve, so the line is level where it turns around. */
function swingHeight(from: number, to: number, along: number) {
  return from + ((to - from) * (1 - Math.cos(along * Math.PI))) / 2;
}

/** Height of the line at any angle. */
export function heightAt({ turns }: Loop, angle: number) {
  const position = (mod(angle, TAU) / TAU) * turns.length;
  const swing = Math.floor(position);
  const from = turns[swing % turns.length];
  const to = turns[(swing + 1) % turns.length];
  return swingHeight(from, to, position - swing);
}

/**
 * Angle at a position counted in members; 2.5 is halfway from member 2 to 3.
 * Positions past the ends carry on around the loop.
 */
export function angleAt({ angles }: Loop, position: number) {
  const count = angles.length;
  const whole = Math.floor(position);
  const index = mod(whole, count);
  const laps = Math.floor(whole / count);
  const from = angles[index];
  const to = index === count - 1 ? angles[0] + TAU : angles[index + 1];
  return laps * TAU + from + (to - from) * (position - whole);
}
