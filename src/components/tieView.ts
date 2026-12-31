/**
 * The pink tie behind the ring, written in LaTeX. Characters that would touch
 * anything in front of the tie are left out, so everything stays easy to read.
 *
 * Sizes are fractions of the ring's width, except the shape, which is in
 * fractions of the tie's length with zero at the middle of its top edge.
 */

const LENGTH = 1.2;
/** How far the tie starts above the ring. */
const RISE = 0.09;
const TILT_DEGREES = -3;
/** Text gets relatively bigger on small rings, so there are never too many characters. */
const FONT_SIZE = 1 / 56;
const SMALLEST_FONT = 8.5;

const KNOT = [
  [-0.088, 0],
  [0.088, 0],
  [0.058, 0.115],
  [-0.058, 0.115],
];
const BLADE = [
  [-0.06, 0.128],
  [0.06, 0.128],
  [0.2, 0.83],
  [0, 0.99],
  [-0.2, 0.83],
];

const TEXT = [
  String.raw`\begin{proof} Let $\varepsilon>0$ be given.`,
  String.raw`\sum_{n=1}^{\infty}\frac{1}{n^2}=\frac{\pi^2}{6}`,
  String.raw`\therefore e^{i\pi}+1=0`,
  String.raw`\int_a^b f'(x)\,dx=f(b)-f(a)`,
  String.raw`\binom{n}{k}=\binom{n-1}{k-1}+\binom{n-1}{k}`,
  String.raw`\forall x\in\mathbb{R}\;\exists\,\delta`,
  String.raw`\lim_{n\to\infty}\left(1+\frac{1}{n}\right)^n=e`,
  String.raw`A\vec{x}=\lambda\vec{x} \det(A-\lambda I)=0`,
  String.raw`p\mid a^p-a \varphi(mn)=\varphi(m)\varphi(n)`,
  String.raw`|G|=[G:H]\,|H| \text{WLOG assume }x\le y`,
  String.raw`\text{Trivial.} \qed \end{proof} `,
].join(' ');

/** What the tie makes room for, besides the ring. Text is measured line by line, the rest as whole boxes. */
const TEXT_IN_FRONT = 'h1, header p, .picked > *';
const BOXES_IN_FRONT = '.join, .people';

/** Points checked across and down each character when looking for something in front of it. */
const CHECKS = 3;
/** Anything more see-through than this, out of 255, doesn't count as being in front. */
const VISIBLE = 14;

interface Character {
  x: number;
  y: number;
  column: number;
  row: number;
  letter: string;
  /** Name of its colour in styles.css. */
  colour: string;
}

export interface TieView {
  /** Draws the tie around whatever is in front of it now. */
  draw(): void;
  resize(): void;
}

/** `area` is the ring's square, and `ring` is the canvas the ring is drawn on. */
export function createTieView(
  area: HTMLElement,
  canvas: HTMLCanvasElement,
  ring: HTMLCanvasElement,
): TieView | null {
  const ctx = canvas.getContext('2d');
  const mask = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!ctx || !mask) return null;

  let characters: Character[] = [];
  let characterWidth = 1;
  let lineHeight = 1;
  let ratio = 1;
  let font = '';
  let colours = new Map<string, string>();

  function resize() {
    const size = area.clientWidth;
    const length = size * LENGTH;
    canvas.style.top = `${-size * RISE}px`;
    canvas.style.height = `${length}px`;
    ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = size * ratio;
    canvas.height = length * ratio;

    const style = getComputedStyle(canvas);
    const names = ['--tie', '--tie-knot', '--tie-stripe', '--tie-line'];
    colours = new Map(names.map((name) => [name, style.getPropertyValue(name).trim()]));

    const fontSize = Math.max(SMALLEST_FONT, size * FONT_SIZE);
    font = `${fontSize}px ${style.fontFamily}`;
    ctx!.font = font;
    characterWidth = ctx!.measureText('M').width;
    lineHeight = fontSize * 1.1;
    characters = layOut(size, length);
    draw();
  }

  /** Fills the shape of the tie with text, one character at a time. */
  function layOut(width: number, length: number) {
    const knot = outline(KNOT, length);
    const blade = outline(BLADE, length);
    const toTie = new DOMMatrix()
      .translate(width / 2, 0)
      .rotate(TILT_DEGREES)
      .inverse();
    const filled: Character[] = [];

    for (let row = 0; row * lineHeight < length; row++) {
      for (let column = 0; column * characterWidth < width; column++) {
        const x = column * characterWidth;
        const y = row * lineHeight;
        const spot = toTie.transformPoint({ x: x + characterWidth / 2, y: y + lineHeight / 2 });
        const inKnot = mask!.isPointInPath(knot, spot.x, spot.y);
        if (!inKnot && !mask!.isPointInPath(blade, spot.x, spot.y)) continue;
        filled.push({
          x,
          y,
          column,
          row,
          letter: TEXT[filled.length % TEXT.length],
          colour: inKnot ? '--tie-knot' : stripeAt(spot.x / length, spot.y / length),
        });
      }
    }
    return filled;
  }

  /** Marks everything in front of the tie on a small picture, with a few pixels for each character. */
  function findWhatIsInFront() {
    const { canvas: picture } = mask!;
    picture.width = Math.ceil((canvas.width / ratio / characterWidth) * CHECKS);
    picture.height = Math.ceil((canvas.height / ratio / lineHeight) * CHECKS);
    const across = CHECKS / characterWidth;
    const down = CHECKS / lineHeight;
    const origin = canvas.getBoundingClientRect();
    const place = (box: DOMRect, margin: number): [number, number, number, number] => [
      (box.left - origin.left - margin) * across,
      (box.top - origin.top - margin / 2) * down,
      (box.width + 2 * margin) * across,
      (box.height + margin) * down,
    ];

    mask!.imageSmoothingQuality = 'high';
    if (ring.width) mask!.drawImage(ring, ...place(ring.getBoundingClientRect(), 0));

    const page = area.closest('main') ?? area;
    for (const element of page.querySelectorAll(TEXT_IN_FRONT)) {
      const range = document.createRange();
      range.selectNodeContents(element);
      for (const line of range.getClientRects()) mask!.fillRect(...place(line, 5));
    }
    for (const element of page.querySelectorAll(BOXES_IN_FRONT)) {
      mask!.fillRect(...place(element.getBoundingClientRect(), 5));
    }

    const { width, height } = picture;
    const { data } = mask!.getImageData(0, 0, width, height);
    return ({ column, row }: Character) => {
      // One extra point on every side, to leave a little space.
      for (let y = row * CHECKS - 1; y <= (row + 1) * CHECKS; y++) {
        for (let x = column * CHECKS - 1; x <= (column + 1) * CHECKS; x++) {
          if (x < 0 || y < 0 || x >= width || y >= height) continue;
          if (data[(y * width + x) * 4 + 3] > VISIBLE) return true;
        }
      }
      return false;
    };
  }

  function draw() {
    if (!characters.length) return;
    const isCovered = findWhatIsInFront();
    ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx!.clearRect(0, 0, canvas.width, canvas.height);
    ctx!.font = font;
    ctx!.textBaseline = 'top';
    const shows = characters.map((character) => character.letter !== ' ' && !isCovered(character));
    characters.forEach((character, i) => {
      // A character on its own looks like a speck, so it's left out too.
      if (!shows[i] || (!shows[i - 1] && !shows[i + 1])) return;
      ctx!.fillStyle = colours.get(character.colour)!;
      ctx!.fillText(character.letter, character.x, character.y);
    });
  }

  return { draw, resize };
}

function outline(points: number[][], length: number) {
  const path = new Path2D();
  for (const [x, y] of points) path.lineTo(x * length, y * length);
  path.closePath();
  return path;
}

/** Colour at a spot on the blade: diagonal stripes, each with a thin line beside it. */
function stripeAt(x: number, y: number) {
  const along = ((y + x * 0.8) * 7 + 1) % 1;
  if (along < 0.17) return '--tie-stripe';
  return along < 0.25 ? '--tie-line' : '--tie';
}
