// Runs in a Web Worker of the reader's browser and turns code into colored HTML with Shiki.
import { bundledLanguages, createHighlighter, type BundledLanguage } from 'shiki/bundle/full';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import type { HighlightRequest, HighlightResponse } from './highlight-messages.ts';

const THEMES = { light: 'github-light-default', dark: 'github-dark-default' } as const;

const isBundledLanguage = (name: string): name is BundledLanguage => Object.hasOwn(bundledLanguages, name);

const highlighterPromise = createHighlighter({
  themes: Object.values(THEMES),
  langs: [],
  engine: createJavaScriptRegexEngine({ forgiving: true }),
});

const highlight = async ({ languageName, code }: HighlightRequest): Promise<string | null> => {
  if (!isBundledLanguage(languageName)) return null;
  try {
    const highlighter = await highlighterPromise;
    // Each language is a separate file, so only the languages used in the post are downloaded.
    await highlighter.loadLanguage(languageName);
    return highlighter.codeToHtml(code, {
      lang: languageName,
      themes: THEMES,
      // Colors come out as CSS variables only; the page style picks light or dark.
      defaultColor: false,
    });
  } catch (error) {
    console.error(`Could not highlight a ${languageName} code block`, error);
    return null;
  }
};

self.addEventListener('message', async ({ data }: MessageEvent<HighlightRequest>) => {
  const response: HighlightResponse = { index: data.index, html: await highlight(data) };
  self.postMessage(response);
});
