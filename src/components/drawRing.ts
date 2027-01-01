import type { Label } from '../lib/labels.ts';
import type { Lens } from '../lib/lens.ts';
import { numberYears, TAU } from '../lib/loop.ts';
import type { Member } from '../lib/members.ts';
import { slotCount, slotOf } from '../lib/slots.ts';

/**
 * Draws the ring: a circle for each person, overlapping like a chain, with
 * their names around the outside. Empty circles fill the ring while it's small,
 * with an invitation where a name would be. Sizes are in units, with the ring's square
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
  /** Which way each name is written, one for every circle. */
  labels: Label[];
}

/** What the drawing needs to know about someone. */
export interface Person {
  /** Their name as shown around the ring. */
  name: string;
  /** Width of their name at a font size of 1, in bold, so it still fits when they're picked. */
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
  /** For circles that aren't anyone's yet, and the words beside them. */
  empty: string;
  emptyName: string;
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

const LARGEST_NAME = 22;
const EMPTY_NAME = 13;
const LARGEST_EMPTY_NAME = 18;
/** Written beside the empty circles, in turn. */
const INVITATIONS = [
  'your name here',
  'or here',
  'you, perhaps',
  'or a friend',
  'still free',
  'maybe yours',
  'room for one more',
];
/** Largest size when not magnified. With only a few people there's room for more, which helps on phones. */
const largestRestingName = (count: number) => (count < 20 ? 17 : 14);
/** Letters in the longest name that's shown whole around the ring. */
const LONGEST_NAME = 25;
/** How far names can reach from the centre, and how far when magnified. Any farther would go off the side of a phone. */
const NAME_LIMIT = 330;
const MAGNIFIED_NAME_LIMIT = 348;
/**
 * How much long names are brought towards the usual length, so the curve looks smooth: 0 not at all,
 * 1 fully. Half comes from their size and half from their letters' width, neither below the limit.
 * Short names don't grow, or they'd stand out more than whoever is picked.
 */
const EVENNESS = 0.8;
const MOST_EVENING = 0.84;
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
    emptyName: colour('--empty-name'),
    names: [colour('--name-a'), colour('--name-b')],
  };
}

/** Prepares people for drawing. Do it again once the font has loaded, because names change width. */
export function describePeople(
  ctx: CanvasRenderingContext2D,
  theme: Theme,
  ring: Member[],
): Person[] {
  const years = numberYears(ring);
  return ring.map(({ name: fullName, graduationYear }) => {
    const name = shorten(fullName);
    return {
      name,
      nameWidth: widthOf(ctx, theme, name, 700),
      classIndex: years.get(graduationYear)!,
    };
  });
}

/** Cuts off very long names, which would be too small to read. The middle of the ring and the list have all of it. */
const shorten = (name: string) =>
  name.length > LONGEST_NAME ? `${name.slice(0, LONGEST_NAME - 1).trimEnd()}…` : name;

/** Width of some text at a font size of 1. */
function widthOf(ctx: CanvasRenderingContext2D, theme: Theme, text: string, weight = 500) {
  ctx.font = `${weight} 100px ${theme.font}`;
  return ctx.measureText(text).width / 100;
}

/** Radius of the ring, and of each circle on it. */
export function ringSize(count: number) {
  if (count < 60) return { ring: 171, circle: 26 };
  return { ring: 174, circle: 24 };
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

/** Who has each circle: the index in `people` for every slot that's taken. */
const ownersOf = (people: Person[]) => new Map(people.map((_, i) => [slotOf(i, people.length), i]));

/** The angle each circle appears at. */
export const circleAngles = (slots: number, lens: Lens, turn: number) =>
  Array.from({ length: slots }, (_, slot) => lens.out((slot * TAU) / slots) + turn);

function placeCircles({ people, lens, turn }: RingFrame): Spot[] {
  const slots = slotCount(people.length);
  const { ring, circle } = ringSize(slots);
  return circleAngles(slots, lens, turn).map((angle, slot) => {
    const place = (slot * TAU) / slots;
    return {
      angle,
      ...pointAt(ring, angle),
      radius: circle * (1 + 0.2 * lens.swell(place)),
      thicker: Math.min(2.6, Math.sqrt(lens.zoom(place))),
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
  const owners = ownersOf(people);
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
  { people, matches, selected, lens, labels }: RingFrame,
  spots: Spot[],
) {
  const gap = TAU / spots.length;
  const { ring, circle } = ringSize(spots.length);
  const start = ring + circle + 10;
  const room = gap * start;
  const owners = ownersOf(people);
  const searching = matches.includes(false);

  // Size of the name at the centre of the magnifier. Everyone else's goes by it, so none are
  // larger, even beside a long name that has to be smaller to fit.
  let largestName = 0;
  spots.forEach((_, slot) => {
    const person = people[owners.get(slot) ?? -1];
    const fits = person ? (MAGNIFIED_NAME_LIMIT - start) / person.nameWidth : LARGEST_NAME;
    largestName += Math.min(LARGEST_NAME, fits) * lens.centred(slot * gap);
  });

  const widths = people.map(({ nameWidth }) => nameWidth).sort((a, b) => a - b);
  const usualWidth = widths[Math.floor(widths.length / 2)];

  ctx.textBaseline = 'middle';
  spots.forEach(({ angle, radius }, slot) => {
    const owner = owners.get(slot);
    const person = owner === undefined ? undefined : people[owner];
    const text = person?.name ?? INVITATIONS[slot % INVITATIONS.length];
    const width = person?.nameWidth ?? widthOf(ctx, theme, text);

    const place = slot * gap;
    const swell = lens.swell(place);
    const resting = Math.min(person ? largestRestingName(people.length) : EMPTY_NAME, room * 0.8);
    const largest = person ? Math.max(largestName, resting) : LARGEST_EMPTY_NAME;
    // Whoever is closest to the centre keeps their own proportions.
    const evening =
      Math.max(MOST_EVENING, Math.min(1, usualWidth / width) ** (EVENNESS / 2)) **
      (1 - Math.min(1, 2 * lens.centred(place)));
    const size = Math.min(
      (resting + (largest - resting) * swell) * evening,
      room * lens.zoom(place) * (0.8 + 0.3 * swell),
      (NAME_LIMIT + (MAGNIFIED_NAME_LIMIT - NAME_LIMIT) * swell - start) / (width * evening),
    );
    const { x, y } = pointAt(start + radius - circle, angle);
    const { flipped, shown } = labels[slot];

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle - Math.PI / 2 + (flipped ? Math.PI : 0));
    ctx.scale(evening, 1);
    ctx.textAlign = flipped ? 'right' : 'left';
    if (person) {
      const picked = owner === selected;
      ctx.font = `${picked ? 700 : 500} ${size.toFixed(2)}px ${theme.font}`;
      ctx.fillStyle = picked ? theme.ink : theme.names[person.classIndex % theme.names.length];
      ctx.globalAlpha = matches[owner!] ? 1 : FADED;
    } else {
      ctx.font = `italic 500 ${size.toFixed(2)}px ${theme.font}`;
      ctx.fillStyle = theme.emptyName;
      ctx.globalAlpha = searching ? 0.4 : 1;
    }
    ctx.globalAlpha *= shown;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  });
}
