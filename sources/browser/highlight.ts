// Runs in the reader's browser: colors the code blocks of a post with Shiki.
// The Worker sends plain code blocks, so a post stays readable if this file fails to load.
import { bundledLanguages, createHighlighter, type BundledLanguage } from 'shiki/bundle/full';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';

const LANGUAGE_CLASS_PREFIX = 'language-';
const THEMES = { light: 'github-light-default', dark: 'github-dark-default' } as const;

const isBundledLanguage = (name: string): name is BundledLanguage => Object.hasOwn(bundledLanguages, name);

// Reads the name from a class such as "language-ts" or "language-ts{1,3}". Returns null for unknown languages.
const languageOf = (element: Element): BundledLanguage | null => {
  const className = [...element.classList].find((name) => name.startsWith(LANGUAGE_CLASS_PREFIX));
  const name = className?.slice(LANGUAGE_CLASS_PREFIX.length).split(/[{,:]/)[0].toLowerCase() ?? '';
  return isBundledLanguage(name) ? name : null;
};

const blocks = [...document.querySelectorAll(`pre > code[class*="${LANGUAGE_CLASS_PREFIX}"]`)].flatMap((element) => {
  const language = languageOf(element);
  return language ? [{ element, language }] : [];
});

if (blocks.length > 0) {
  const highlighter = await createHighlighter({
    themes: Object.values(THEMES),
    langs: [],
    engine: createJavaScriptRegexEngine({ forgiving: true }),
  });

  await Promise.all(
    blocks.map(async ({ element, language }) => {
      try {
        // Each language is a separate file, so only the languages used in the post are downloaded.
        await highlighter.loadLanguage(language);
        const html = highlighter.codeToHtml((element.textContent ?? '').replace(/\n$/, ''), {
          lang: language,
          themes: THEMES,
          // Colors come out as CSS variables only; the page style picks light or dark.
          defaultColor: false,
        });
        const highlighted = new DOMParser().parseFromString(html, 'text/html').querySelector('pre > code');
        if (!highlighted) return;
        element.replaceChildren(...highlighted.childNodes);
        element.classList.add('highlighted');
      } catch (error) {
        console.error(`Could not highlight a ${language} code block`, error);
      }
    }),
  );
}
