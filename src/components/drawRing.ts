import type { Lens } from '../lib/lens.ts';
import { TAU } from '../lib/loop.ts';
import type { Member } from '../lib/members.ts';
import { angleOf, slotCount, slotOf } from '../lib/slots.ts';

/**
 * Draws the ring: a circle for each person, overlapping like a chain, with
 * their names around the outside. Empty circles fill the ring while it's small. Sizes are in units, with the ring's square
 * UNITS wide. Angles are in radians, clockwise from the top.
 */

export const UNITS = 640;
const CENTRE = UNITS / 2;

/** Names can poke out of the square by this much, so the canvas is bigger on every side. */
export const OVERHANG = 48;

export interface RingFrame {
  /** Everyone, in the order they go around the ring. */
  people: Person[];
  /** Whoever doesn't match the search is faded. */
  matches: boolean[];
  /** Index of whoever is picked. */
  selected: number;
  lens: Lens;
  /** How far the whole ring is turned. */
  turn: number;
}

/** What the drawing needs to know about someone. */
export interface Person {
  name: string;
  /** Width of their name at a font size of 1. */
  nameWidth: number;
  /** Counts up from one graduation year to the next, to give each its own colour. */
  classIndex: number;
}

export interface Theme {
  ink: string;
  paper: string;
  font: string;
  /** Circle colours, which take turns by graduation year. */
  circles: string[];
  /** Name colours, which do the same. */
  names: string[];
  /** For circles that aren't anyone's yet. */
  empty: string;
}

/** Where a circle goes. */
interface Spot {
  angle: number;
  x: number;
  y: number;
  radius: number;
  /** How much thicker their line is. */
  thicker: number;
}

const LARGEST_NAME = 21;
/** Largest size when not magnified. With only a few people there's room for more, which helps on phones. */
const largestRestingName = (count: number) => (count < 20 ? 17 : 14);
/** How far names can reach from the centre, and how much farther when magnified. */
const NAME_LIMIT = 330;
const NAME_LIMIT_EXTRA = 34;
const FADED = 0.12;
/** Thickness of an empty circle's line, compared with a person's. */
const EMPTY_LINE = 0.5;

/** Reads the colours and font from styles.css, so they are only set there. */
export function readTheme(canvas: HTMLCanvasElement): Theme {
  const page = getComputedStyle(document.body);
  const own = getComputedStyle(canvas);
  const colour = (name: string) => own.getPropertyValue(name).trim();
  return {
    ink: page.color,
    paper: page.backgroundColor,
    font: page.fontFamily,
    circles: [colour('--wine'), colour('--pink'), colour('--mustard')],
    empty: colour('--empty'),
    names: [colour('--name-a'), colour('--name-b')],
  };
}

/** Prepares people for drawing. Do it again once the font has loaded, because names change width. */
export function describePeople(
  ctx: CanvasRenderingContext2D,
  theme: Theme,
  ring: Member[],
): Person[] {
  ctx.font = `500 100px ${theme.font}`;
  let classIndex = 0;
  return ring.map(({ name, graduationYear }, i) => {
    if (i > 0 && graduationYear !== ring[i - 1].graduationYear) classIndex++;
    return { name, nameWidth: ctx.measureText(name).width / 100, classIndex };
  });
}

/** Radius of the ring, and of each circle on it. */
export function ringSize(count: number) {
  if (count < 60) return { ring: 156, circle: 27 };
  return { ring: 160, circle: 25 };
}

/** Thickness of a circle's line, and the gap left where it passes over another. */
function lineSize(count: number) {
  if (count < 60) return { line: 4.3, gap: 3.6 };
  if (count < 200) return { line: 1.95, gap: 1.44 };
  return { line: 0.94, gap: 0.65 };
}

const pointAt = (radius: number, angle: number) => ({
  x: CENTRE + radius * Math.sin(angle),
  y: CENTRE - radius * Math.cos(angle),
});

/** Draws one frame. The canvas must already be scaled to units. */
export function drawRing(ctx: CanvasRenderingContext2D, theme: Theme, frame: RingFrame) {
  ctx.clearRect(-OVERHANG, -OVERHANG, UNITS + 2 * OVERHANG, UNITS + 2 * OVERHANG);
  const spots = placeCircles(frame);
  drawCircles(ctx, theme, frame, spots);
  drawNames(ctx, theme, frame, spots);
}

function placeCircles({ people, lens, turn }: RingFrame): Spot[] {
  const slots = slotCount(people.length);
  const { ring, circle } = ringSize(slots);
  const magnified = slots > 60;
  return Array.from({ length: slots }, (_, slot) => {
    const place = (slot * TAU) / slots;
    const angle = lens.out(place) + turn;
    return {
      angle,
      ...pointAt(ring, angle),
      radius: magnified ? circle * (1 + 0.2 * lens.swell(place)) : circle,
      thicker: magnified ? Math.min(2.6, Math.sqrt(lens.zoom(place))) : 1,
    };
  });
}

function drawCircles(
  ctx: CanvasRenderingContext2D,
  theme: Theme,
  { people, matches, selected }: RingFrame,
  spots: Spot[],
) {
  const { ring, circle } = ringSize(spots.length);
  const { line, gap } = lineSize(spots.length);
  const owners = new Map(people.map((_, i) => [slotOf(i, people.length), i]));
  const searching = matches.includes(false);

  const outline = ({ x, y, radius }: Spot, colour: string, width: number) => {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  /** One circle, with a border of paper so it looks like it passes over the ones below. */
  const drawOne = (slot: number) => {
    const spot = spots[slot];
    const owner = owners.get(slot);
    const width = (owner === undefined ? line * EMPTY_LINE : line) * spot.thicker;
    outline(spot, theme.paper, width + gap * spot.thicker);
    if (owner === undefined) {
      ctx.globalAlpha = searching ? 0.5 : 1;
      outline(spot, theme.empty, width);
    } else {
      ctx.globalAlpha = matches[owner] ? 1 : FADED;
      outline(spot, theme.circles[people[owner].classIndex % theme.circles.length], width);
    }
    ctx.globalAlpha = 1;
  };
  // People's circles go on top of the empty ones, so none of them are cut into.
  const chainOf = (included: (slot: number) => boolean) =>
    drawChain(ctx, spots, ring, circle, (slot) => {
      if (included(slot)) drawOne(slot);
    });
  if (owners.size < spots.length) chainOf((slot) => !owners.has(slot));
  chainOf((slot) => owners.has(slot));

  const spot = spots[slotOf(selected, people.length)];
  const width = Math.max(line * spot.thicker, 3.4);
  outline(spot, theme.paper, width + 4.3);
  outline(spot, theme.ink, width);
}

/**
 * Draws circles that each lie over the one before, all the way around. Drawn in
 * order, the last would lie over the first and the ring would have a visible
 * start. So the two sides of the join are drawn in different orders.
 */
function drawChain(
  ctx: CanvasRenderingContext2D,
  spots: Spot[],
  ring: number,
  circle: number,
  drawOne: (index: number) => void,
) {
  const signedAngle = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
  const first = spots[0].angle;
  const join = first - signedAngle(first - spots[spots.length - 1].angle) / 2;
  const reach = Math.asin(Math.min(1, (circle * 1.25) / ring)) * 1.1;

  const before: number[] = [];
  const after: number[] = [];
  const rest: number[] = [];
  spots.forEach(({ angle }, i) => {
    const offset = signedAngle(angle - join);
    const isBefore = offset < 0 && offset > -reach;
    if (isBefore) before.push(i);
    else rest.push(i);
    if (offset >= 0 && offset < reach) after.push(i);
  });

  /** Draws on one side of the join only. */
  const onSide = (side: 1 | -1, draw: () => void) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(CENTRE, CENTRE);
    for (let i = 0; i <= 3; i++) {
      const { x, y } = pointAt(UNITS, join + side * i);
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.clip();
    draw();
    ctx.restore();
  };

  onSide(1, () => before.forEach(drawOne));
  rest.forEach(drawOne);
  onSide(-1, () => [...before, ...after].forEach(drawOne));
}

function drawNames(
  ctx: CanvasRenderingContext2D,
  theme: Theme,
  { people, matches, selected, lens }: RingFrame,
  spots: Spot[],
) {
  const count = people.length;
  const gap = TAU / spots.length;
  const { ring, circle } = ringSize(spots.length);
  const start = ring + circle + 10;
  const resting = Math.min(largestRestingName(count), gap * start * 0.8);

  ctx.textBaseline = 'middle';
  people.forEach(({ name, nameWidth, classIndex }, i) => {
    const place = angleOf(i, count);
    const swell = lens.swell(place);
    const { angle, radius } = spots[slotOf(i, count)];
    const size = Math.min(
      resting + (LARGEST_NAME - resting) * swell,
      gap * lens.zoom(place) * start * 0.93,
      (NAME_LIMIT + NAME_LIMIT_EXTRA * swell - start) / nameWidth,
    );
    const { x, y } = pointAt(start + radius - circle, angle);
    // Names on the left half are turned around, so none are upside down.
    const flipped = Math.sin(angle) < 0;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle - Math.PI / 2 + (flipped ? Math.PI : 0));
    ctx.textAlign = flipped ? 'right' : 'left';
    ctx.font = `${i === selected ? 700 : 500} ${size.toFixed(2)}px ${theme.font}`;
    ctx.fillStyle = i === selected ? theme.ink : theme.names[classIndex % theme.names.length];
    ctx.globalAlpha = matches[i] ? 1 : FADED;
    ctx.fillText(name, 0, 0);
    ctx.restore();
  });
}
