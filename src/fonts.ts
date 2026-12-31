import '@fontsource/cmu-concrete/500.css';
import '@fontsource/cmu-concrete/500-italic.css';
import '@fontsource/cmu-concrete/700.css';

/** The styles the page uses. index.html starts downloading the same three early. */
const STYLES = ['500', 'italic 500', '700'];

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
  const waited = new Promise((resolve) => setTimeout(resolve, LONGEST_WAIT_MS));
  return Promise.race([Promise.allSettled(loading), waited]);
}
