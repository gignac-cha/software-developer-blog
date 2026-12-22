// Messages between the page (highlight.ts) and the Web Worker (highlight-worker.ts).
export interface HighlightRequest {
  // Position of the code block in the page.
  index: number;
  languageName: string;
  code: string;
}

export interface HighlightResponse {
  index: number;
  // Null when the language is unknown or highlighting failed, so the block stays plain.
  html: string | null;
}
