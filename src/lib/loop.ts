import type { Member } from './members.ts';

/**
 * The shape of the ring. Used by the drawing and by /next and /prev, so
 * stepping along the pink line always matches where the links go.
 */
export interface Loop {
  /** Members in ring order. Their index is the number shown on the site. */
  ring: Member[];
  /** Position of each member around the loop, in radians. */
  angles: number[];
  /** Heights where the loop turns around, evenly spaced. */
  turns: number[];
}

export const TAU = 2 * Math.PI;
export const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Latest class that has graduated. A year's class counts from July. */
export const lastGraduated = (date: Date) => date.getUTCFullYear() - (date.getUTCMonth() < 6 ? 1 : 0);

/** Alumni are above zero, students below. Far-off years are gently squeezed. */
export function yearHeight(year: number, graduated: number) {
  return year <= graduated
    ? 0.5 + (graduated - year) ** 0.62 * 0.42
    : -0.5 - (year - graduated - 1) ** 0.62 * 0.55;
}

/** With this many real members, the placeholders leave. */
export const ENOUGH = 5;

/** Who is in the ring now: active members, plus placeholders until there are enough real people. */
export function inRing(members: Member[]) {
  const active = members.filter(member => member.active), real = active.filter(member => !member.sample);
  return real.length >= ENOUGH ? real : active;
}

/** Split picks so neighbouring peaks (or dips) differ gradually. */
const spread = <T,>(items: T[]) => [...items.filter((_, i) => i % 2 === 0), ...items.filter((_, i) => i % 2 === 1).reverse()];

/**
 * The loop swings between its oldest and newest members. Everyone else goes on
 * a swing at their own year, wherever there is most room, so the line stays
 * smooth and every point sits at the right height.
 */
export function arrange(members: Member[], date = new Date()): Loop {
  if (!members.length) return { ring: [], angles: [], turns: [] };
  const graduated = lastGraduated(date);
  const sorted = [...members].sort((a, b) => a.graduationYear - b.graduationYear || (a.id < b.id ? -1 : 1));

  // Classmates fan out slightly around their year, so no two points share a height.
  const placed = sorted.map(member => {
    const classmates = sorted.filter(other => other.graduationYear === member.graduationYear);
    const offset = (classmates.indexOf(member) - (classmates.length - 1) / 2) / classmates.length;
    return { member, height: yearHeight(member.graduationYear, graduated) - offset * 0.24 };
  }).sort((a, b) => b.height - a.height);
  if (placed.length === 1) return { ring: [placed[0].member], angles: [0], turns: [placed[0].height, placed[0].height] };

  const peaks = placed.length < 8 ? 1 : placed.length < 40 ? 2 : 3;
  const tops = spread(placed.slice(0, peaks)), dips = spread(placed.slice(-peaks));
  const corners = tops.flatMap((top, i) => [top, dips[i]]);
  const swings = corners.map(corner => [{ member: corner.member, along: 0 }]);

  for (const { member, height } of placed.slice(peaks, -peaks)) {
    let best = { gap: -1, swing: 0, along: 0 };
    corners.forEach((from, swing) => {
      const to = corners[(swing + 1) % corners.length];
      const drop = (from.height - height) / (from.height - to.height);
      const along = Math.acos(Math.max(-1, Math.min(1, 1 - 2 * drop))) / Math.PI;
      const gap = Math.min(1 - along, ...swings[swing].map(other => Math.abs(other.along - along)));
      // Ties go to the first swing. Rounding differs between browsers and the server, so near-equal counts as a tie.
      if (gap > best.gap + 1e-9) best = { gap, swing, along };
    });
    swings[best.swing].push({ member, along: best.along });
  }

  const ordered = swings.flatMap((swing, i) => swing
    .sort((a, b) => a.along - b.along)
    .map(({ member, along }) => ({ member, angle: (i + along) * TAU / corners.length })));
  return { ring: ordered.map(o => o.member), angles: ordered.map(o => o.angle), turns: corners.map(c => c.height) };
}

/** Height of the line at any angle. */
export function heightAt({ turns }: Loop, angle: number) {
  const x = mod(angle, TAU) / TAU * turns.length, i = Math.floor(x) % turns.length;
  const from = turns[i], to = turns[(i + 1) % turns.length];
  return from + (to - from) * (1 - Math.cos((x - Math.floor(x)) * Math.PI)) / 2;
}

/** Angle at a position counted in members; 2.5 is halfway from member 2 to 3. */
export function angleAt({ angles }: Loop, position: number) {
  const n = angles.length, i = Math.floor(position), at = mod(i, n);
  const from = angles[at], to = at === n - 1 ? angles[0] + TAU : angles[at + 1];
  return Math.floor(i / n) * TAU + from + (to - from) * (position - i);
}
