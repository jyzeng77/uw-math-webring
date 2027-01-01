import '@fontsource/cmu-concrete/500.css';
import '@fontsource/cmu-concrete/500-italic.css';
import '@fontsource/cmu-concrete/700.css';
import '@fontsource/cmu-typewriter-text/latin-500.css';
import photo from './mc-1968.webp';

/** The styles the page uses, and the one for the tie. index.html starts downloading the same four early. */
const STYLES = ['500', 'italic 500', '700'];
const TIE_FONT = '500 12px "CMU Typewriter Text"';

/** Windows that show the photo. The same as in styles.css and index.html, so change all three together. */
const PHOTO_WINDOWS =
  '(min-width: 900px) and (max-aspect-ratio: 16 / 9), (min-width: 1100px) and (min-height: 700px)';

/** On a very slow connection, show the page with whatever has loaded after this long. */
const LONGEST_WAIT_MS = 2000;

/**
 * Resolves once the font is ready, so the page never appears in one font and
 * then changes to another. Letters outside the basic set are in separate files,
 * so pass any text that might have them, such as names. `withPhoto` also waits for
 * the photo of MC, in windows with room for it. Never rejects: if something
 * can't load, the page still has to show.
 */
export function assetsReady(text: string, withPhoto: boolean): Promise<unknown> {
  const loading: Promise<unknown>[] = STYLES.map((style) =>
    document.fonts.load(`${style} 18px "CMU Concrete"`, `a${text}`),
  );
  loading.push(document.fonts.load(TIE_FONT));
  if (withPhoto && matchMedia(PHOTO_WINDOWS).matches) {
    const image = new Image();
    image.src = photo;
    loading.push(image.decode());
  }
  const waited = new Promise((resolve) => setTimeout(resolve, LONGEST_WAIT_MS));
  return Promise.race([Promise.allSettled(loading), waited]);
}
