import '@fontsource/cmu-concrete/500.css';
import '@fontsource/cmu-concrete/500-italic.css';
import '@fontsource/cmu-concrete/700.css';
import '@fontsource/cmu-typewriter-text/latin-500.css';

/** The styles the page uses, and the one for the tie. index.html starts downloading the same four early. */
const STYLES = ['500', 'italic 500', '700'];
const TIE_FONT = '500 12px "CMU Typewriter Text"';

/** On a very slow connection, show the page in a fallback font after this long. */
const LONGEST_WAIT_MS = 2000;

/**
 * Resolves once the font is ready, so the page never appears in one font and
 * then changes to another. Letters outside the basic set are in separate files,
 * so pass any text that might have them, such as names. Never rejects: if the
 * font can't load, the page still has to show.
 */
export function fontsReady(text: string): Promise<unknown> {
  const loading = STYLES.map((style) =>
    document.fonts.load(`${style} 18px "CMU Concrete"`, `a${text}`),
  );
  loading.push(document.fonts.load(TIE_FONT));
  const waited = new Promise((resolve) => setTimeout(resolve, LONGEST_WAIT_MS));
  return Promise.race([Promise.allSettled(loading), waited]);
}
