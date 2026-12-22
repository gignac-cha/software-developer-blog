// The footprint browser bundle is imported as text (see `rules` in wrangler.jsonc) and served at /footprint.js.
declare module '*/footprint.bundle.js' {
  const source: string;
  export default source;
}
