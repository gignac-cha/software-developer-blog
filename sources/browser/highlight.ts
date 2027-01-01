// Runs in the reader's browser: colors the code blocks of a post with Shiki and adds buttons to them.
// Shiki itself runs in a Web Worker (highlight-worker.ts), so the page keeps responding on slow phones.
// The server sends plain code blocks, so a post stays readable if this file fails to load.
import { addCodeBlockButtons } from './code-block.ts';
import type { HighlightRequest, HighlightResponse } from './highlight-messages.ts';

const LANGUAGE_CLASS_PREFIX = 'language-';

// Reads the name from a class such as "language-ts" or "language-ts{1,3}".
const languageNameOf = (element: Element): string => {
  const className = [...element.classList].find((name) => name.startsWith(LANGUAGE_CLASS_PREFIX));
  return className?.slice(LANGUAGE_CLASS_PREFIX.length).split(/[{,:]/)[0].toLowerCase() ?? '';
};

const elements = [...document.querySelectorAll(`pre > code[class*="${LANGUAGE_CLASS_PREFIX}"]`)];
// Read before coloring. Markdown rendering adds one line break to the end of every code block.
const codes = elements.map((element) => (element.textContent ?? '').replace(/\n$/, ''));

// Comes before the Web Worker, so the buttons work even if coloring fails.
addCodeBlockButtons(elements, codes);

if (elements.length > 0) {
  const worker = new Worker('/highlight-worker.js', { type: 'module' });
  let remainingCount = elements.length;

  worker.addEventListener('message', ({ data }: MessageEvent<HighlightResponse>) => {
    const element = elements[data.index];
    const highlighted = data.html
      ? new DOMParser().parseFromString(data.html, 'text/html').querySelector('pre > code')
      : null;
    if (highlighted) {
      element.replaceChildren(...highlighted.childNodes);
      element.classList.add('highlighted');
    }
    remainingCount -= 1;
    if (remainingCount === 0) worker.terminate();
  });

  elements.forEach((element, index) => {
    const request: HighlightRequest = {
      index,
      languageName: languageNameOf(element),
      code: codes[index],
    };
    worker.postMessage(request);
  });
}
