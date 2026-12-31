import { Marked, Renderer, Tokenizer, type Tokens } from 'marked';
import type { AdjacentPosts, Post, PostMetadata } from './post.ts';

export const BLOG_TITLE = '개발자 블로그 (프로토타입)';
// Must stay visible on every page, so the layout renders it.
export const AI_NOTICE = '이 블로그는 AI가 만들고, 모든 글을 AI가 작성합니다.';
const BLOG_DESCRIPTION = 'AI가 개발 소식과 기술을 조사해서 쓰는 개발자 블로그입니다. 새 소식의 핵심과 확인할 점, 코드 예시를 정리합니다.';
export const FEED_PATHNAME = '/feed.xml';
// One picture for the whole site: drawing one per post would exceed the CPU limit of the free plan.
const SHARE_IMAGE = {
  pathname: '/share-image.png',
  width: 1200,
  height: 630,
  alternativeText: '개발자 블로그. AI가 만들고, AI가 씁니다.',
};

export const escapeHTML = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const STYLE = `
:root { color-scheme: light dark; --text: #1f2328; --muted: #656d76; --background: #ffffff; --border: #d0d7de; --accent: #0969da; --code: #f6f8fa; }
@media (prefers-color-scheme: dark) { :root { --text: #e6edf3; --muted: #8d96a0; --background: #0d1117; --border: #30363d; --accent: #4493f8; --code: #161b22; } }
* { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
body { margin: 0; background: var(--background); color: var(--text); font: 1.0625rem/1.7 -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif; word-break: keep-all; overflow-wrap: anywhere; }
.site-header, main { max-width: 720px; margin: 0 auto; padding: 0 max(16px, env(safe-area-inset-right)) 0 max(16px, env(safe-area-inset-left)); }
.site-header { padding-top: 32px; padding-bottom: 40px; }
main { padding-bottom: 64px; }
main:focus { outline: none; }
.site-title { margin: 0; font-size: 1.25rem; line-height: 1.7; font-weight: 700; }
.site-title a { color: var(--text); text-decoration: none; }
.site-header p:last-child { margin: 4px 0 0; color: var(--muted); font-size: 0.9375rem; }
.skip-link { position: absolute; top: 8px; left: 8px; padding: 8px 16px; background: var(--background); border-radius: 8px; transform: translateY(-200%); }
.skip-link:focus { transform: none; }
a { color: var(--accent); }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.post-list { list-style: none; padding: 0; margin: 0; }
.post-list li { padding: 20px 0; border-bottom: 1px solid var(--border); }
.post-list h2 { margin: 0 0 4px; font-size: 1.375rem; line-height: 1.4; }
.post-list h2 a { color: var(--text); text-decoration: none; }
.post-list h2 a:hover { text-decoration: underline; }
.post-list p { margin: 4px 0 0; color: var(--muted); }
time, .post-information { color: var(--muted); font-size: 0.875rem; }
.post-information { margin: 0 0 24px; }
.table-of-contents { margin: 0 0 24px; padding: 4px 16px; border: 1px solid var(--border); border-radius: 8px; }
.table-of-contents summary { padding: 8px 0; font-weight: 600; cursor: pointer; }
.table-of-contents ul { list-style: none; margin: 0; padding: 0 0 8px; }
.table-of-contents a { display: block; padding: 8px 0; }
article h1 { font-size: clamp(1.625rem, 1.2rem + 2vw, 2rem); line-height: 1.35; margin: 0 0 8px; }
article h2, article h3 { line-height: 1.4; margin: 2em 0 0.5em; }
pre { background: var(--code); padding: 16px; border-radius: 8px; overflow-x: auto; word-break: normal; overflow-wrap: normal; }
code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.9em; }
.highlighted span { color: var(--shiki-light); }
@media (prefers-color-scheme: dark) { .highlighted span { color: var(--shiki-dark); } }
:not(pre) > code { background: var(--code); padding: 2px 6px; border-radius: 4px; }
/* Keeps room for the copy button before the script adds it, so the text does not move. */
@media (scripting: enabled) { pre:has(> code[class*="language-"]) { padding-top: 44px; } }
.code-block { position: relative; }
.code-block pre { padding-top: 44px; }
.copy-button { position: absolute; top: 0; right: 0; min-width: 44px; min-height: 44px; padding: 0 16px; border: 0; border-radius: 8px; background: none; color: var(--accent); font: inherit; font-size: 0.875rem; line-height: 1.4; cursor: pointer; user-select: none; -webkit-user-select: none; }
.copy-button:hover { text-decoration: underline; }
.copy-status { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.list-navigation { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 16px; margin-top: 16px; }
.list-navigation a { display: inline-flex; align-items: center; justify-self: start; min-height: 44px; }
.list-navigation p { grid-column: 2; margin: 0; color: var(--muted); font-size: 0.875rem; }
.list-navigation .older-posts { grid-column: 3; justify-self: end; }
.post-navigation { margin-top: 48px; padding-top: 16px; border-top: 1px solid var(--border); }
.post-navigation a { display: inline-flex; align-items: center; min-height: 44px; }
.post-navigation .adjacent-post { display: block; padding: 12px 0; border-bottom: 1px solid var(--border); color: var(--text); line-height: 1.5; text-decoration: none; }
.post-navigation .adjacent-post:first-child { margin-top: -16px; }
.post-navigation .adjacent-post:hover .adjacent-post-title { text-decoration: underline; }
.adjacent-post-label { display: block; color: var(--muted); font-size: 0.875rem; }
.adjacent-post + a:not(.adjacent-post) { margin-top: 8px; }
img { max-width: 100%; height: auto; }
.table-scroll { overflow-x: auto; margin: 1em 0; }
table { border-collapse: collapse; font-size: 0.9375rem; }
th, td { padding: 8px 12px; border: 1px solid var(--border); text-align: left; min-width: 7em; }
th { background: var(--code); }
`;

export interface PageOptions {
  // Public address of the blog without a trailing slash, such as https://example.com.
  siteOrigin: string;
  footprintEndpoint?: string;
}

// Seeds the endpoint for @tes.cha/footprint and loads its bundle, which sends one beacon per page load.
const footprintScripts = (endpoint: string | undefined): string => {
  if (!endpoint) return '';
  const endpointLiteral = JSON.stringify(endpoint).replaceAll('<', '\\u003c');
  return `<script>localStorage.setItem('footprint:endpoint', ${endpointLiteral});</script>
<script type="module" src="/footprint.js"></script>`;
};

interface Page {
  title: string;
  description?: string;
  // Path of the canonical address. Left out for pages that search engines must not index.
  pathname?: string;
  // Extra tags for the head element.
  headHTML?: string;
  // Post list pages have no heading of their own, so the blog title is their main heading and starts their title.
  isPostList?: boolean;
  content: string;
}

export const postPathname = (slug: string): string => `/posts/${encodeURIComponent(slug)}`;

const listPathname = (pageNumber: number): string => (pageNumber === 1 ? '/' : `/pages/${pageNumber}`);

const jsonLinkedDataScript = (data: object): string =>
  `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;

// Tags that search engines, link previews and feed readers read.
const discoveryTags = (page: Page, siteOrigin: string): string => {
  if (page.pathname === undefined) return '<meta name="robots" content="noindex">';
  const url = `${siteOrigin}${page.pathname}`;
  const description = page.description
    ? `<meta name="description" content="${escapeHTML(page.description)}">
<meta property="og:description" content="${escapeHTML(page.description)}">
`
    : '';
  return `${description}<meta name="robots" content="max-image-preview:large">
<link rel="canonical" href="${escapeHTML(url)}">
<link rel="alternate" type="application/atom+xml" title="${escapeHTML(BLOG_TITLE)}" href="${FEED_PATHNAME}">
<meta property="og:site_name" content="${escapeHTML(BLOG_TITLE)}">
<meta property="og:locale" content="ko_KR">
<meta property="og:title" content="${escapeHTML(page.title)}">
<meta property="og:url" content="${escapeHTML(url)}">
<meta property="og:image" content="${escapeHTML(siteOrigin + SHARE_IMAGE.pathname)}">
<meta property="og:image:width" content="${SHARE_IMAGE.width}">
<meta property="og:image:height" content="${SHARE_IMAGE.height}">
<meta property="og:image:alt" content="${escapeHTML(SHARE_IMAGE.alternativeText)}">
<meta name="twitter:card" content="summary_large_image">`;
};

const layout = (page: Page, options: PageOptions): string => {
  const siteTitleTag = page.isPostList ? 'h1' : 'p';
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHTML(page.isPostList ? page.title : `${page.title} | ${BLOG_TITLE}`)}</title>
${discoveryTags(page, options.siteOrigin)}
${page.headHTML ?? ''}
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0d1117" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/icon.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<style>${STYLE}</style>
${footprintScripts(options.footprintEndpoint)}
</head>
<body>
<a class="skip-link" href="#content">본문으로 건너뛰기</a>
<header class="site-header">
<${siteTitleTag} class="site-title"><a href="/">${escapeHTML(BLOG_TITLE)}</a></${siteTitleTag}>
<p>${escapeHTML(AI_NOTICE)}</p>
</header>
<main id="content" tabindex="-1">
${page.content}
</main>
</body>
</html>`;
};

export interface ListPosition {
  // Counted from 1, the page with the newest posts.
  pageNumber: number;
  pageCount: number;
}

const listNavigation = ({ pageNumber, pageCount }: ListPosition): string => {
  if (pageCount === 1) return '';
  const newerLink = pageNumber > 1 ? `<a href="${listPathname(pageNumber - 1)}">최신 글</a>\n` : '';
  const olderLink =
    pageNumber < pageCount ? `\n<a class="older-posts" href="${listPathname(pageNumber + 1)}">지난 글</a>` : '';
  return `
<nav class="list-navigation" aria-label="글 목록 페이지">
${newerLink}<p>${pageNumber} / ${pageCount}</p>${olderLink}
</nav>`;
};

// Renders one page of the post list. The first page is the home page.
export const renderPostList = (posts: PostMetadata[], position: ListPosition, options: PageOptions): string => {
  const isHome = position.pageNumber === 1;
  const items = posts
    .map(
      (post) => `<li>
<h2><a href="${postPathname(post.slug)}">${escapeHTML(post.title)}</a></h2>
<time datetime="${escapeHTML(post.date)}">${escapeHTML(post.date)}</time>
${post.description ? `<p>${escapeHTML(post.description)}</p>` : ''}
</li>`,
    )
    .join('\n');
  const list = posts.length > 0 ? `<ul class="post-list">\n${items}\n</ul>` : '<p>아직 포스트가 없습니다.</p>';
  const websiteDataHTML = jsonLinkedDataScript({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: BLOG_TITLE,
    description: BLOG_DESCRIPTION,
    url: `${options.siteOrigin}/`,
    inLanguage: 'ko',
  });
  return layout(
    {
      title: isHome ? BLOG_TITLE : `${BLOG_TITLE} - ${position.pageNumber}페이지`,
      description: BLOG_DESCRIPTION,
      pathname: listPathname(position.pageNumber),
      headHTML: `<meta property="og:type" content="website">${isHome ? `\n${websiteDataHTML}` : ''}`,
      isPostList: true,
      content: `${list}${listNavigation(position)}`,
    },
    options,
  );
};

// Loads Shiki in the browser, only for posts that have a code block with a language.
// Highlighting in the Worker would exceed the 10 ms CPU limit of the free plan on the first request.
const highlightScript = (bodyHTML: string): string =>
  bodyHTML.includes('<code class="language-') ? '<script type="module" src="/highlight.js"></script>' : '';

interface Heading {
  id: string;
  // Text of the heading without tags, already escaped for HTML.
  labelHTML: string;
}

// Keeps only the text of rendered inline HTML, with the alternative text in place of an image.
const removeTags = (html: string): string =>
  html.replace(/<img\b[^>]*?\balt="([^"]*)"[^>]*>/g, '$1').replace(/<[^>]*>/g, '');

// Collects the headings of one post, so every post needs its own instance.
class PostRenderer extends Renderer {
  // The main element of the layout already uses the id "content".
  private readonly usedIDs = new Set(['content']);
  readonly secondLevelHeadings: Heading[] = [];

  private createHeadingID(labelHTML: string): string {
    const name = labelHTML
      .replace(/&#?\w+;/g, ' ')
      .normalize('NFC')
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
      .replace(/^-|-$/g, '');
    const base = /[\p{L}\p{N}]/u.test(name) ? name : 'section';
    let id = base;
    for (let number = 2; this.usedIDs.has(id); number += 1) id = `${base}-${number}`;
    this.usedIDs.add(id);
    return id;
  }

  override heading(token: Tokens.Heading): string {
    if (token.depth !== 2 && token.depth !== 3) return super.heading(token);
    const contentHTML = this.parser.parseInline(token.tokens);
    const labelHTML = removeTags(contentHTML);
    const id = this.createHeadingID(labelHTML);
    if (token.depth === 2) this.secondLevelHeadings.push({ id, labelHTML });
    return `<h${token.depth} id="${id}">${contentHTML}</h${token.depth}>\n`;
  }

  // Wide code and tables scroll sideways on small screens, and tabindex lets keyboard users scroll them.
  override code(token: Tokens.Code): string {
    return super.code(token).replace('<pre>', '<pre tabindex="0">');
  }

  override table(token: Tokens.Table): string {
    return `<div class="table-scroll" role="group" aria-label="표" tabindex="0">${super.table(token)}</div>\n`;
  }

  // The checkbox of a task list has no label element, so screen readers need its state as a name.
  override checkbox(token: Tokens.Checkbox): string {
    return super.checkbox(token).replace('<input ', `<input aria-label="${token.checked ? '완료' : '미완료'}" `);
  }
}

// Bold text without inner asterisks that is directly followed by Hangul, such as a particle.
const STRONG_BEFORE_HANGUL = /^\*\*(?!\s)([^*]+)(?<!\s)\*\*(?=\p{Script=Hangul})/u;

// Adapts Markdown to Korean text. Its own instance keeps the global marked unchanged.
const koreanMarkdown = new Marked({
  // marked ignores the methods of a Tokenizer subclass here, so this is a plain object.
  tokenizer: {
    // Markdown does not close bold text between punctuation and a letter, but Korean particles follow without a space: **"인용"**은
    emStrong(source, maskedSource, previousCharacter) {
      const token = Tokenizer.prototype.emStrong.call(this, source, maskedSource, previousCharacter);
      if (token) return token;
      // The masked source has the same length, with asterisks in code, links and escapes replaced.
      const match = STRONG_BEFORE_HANGUL.exec(maskedSource.slice(-source.length));
      if (!match) return undefined;
      const raw = source.slice(0, match[0].length);
      const text = raw.slice(2, -2);
      return { type: 'strong', raw, text, tokens: this.lexer.inlineTokens(text) };
    },
    // A single tilde marks a range, such as 5~10분, so only two tildes strike text through. False falls back to marked.
    del(source) {
      return source.startsWith('~~') ? false : undefined;
    },
  },
});

const MINIMUM_TABLE_OF_CONTENTS_HEADINGS = 3;

const tableOfContents = (headings: Heading[]): string => {
  if (headings.length < MINIMUM_TABLE_OF_CONTENTS_HEADINGS) return '';
  const items = headings.map(({ id, labelHTML }) => `<li><a href="#${id}">${labelHTML}</a></li>`).join('\n');
  return `<nav class="table-of-contents" aria-label="목차">
<details>
<summary>목차</summary>
<ul>
${items}
</ul>
</details>
</nav>
`;
};

// Posts only have a day, so the time is midnight in Korea. Returns null for a missing or malformed date.
export const startOfDay = (date: string): string | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  // Rejects days that do not exist, such as 2026-02-30, which Date moves to another day.
  const day = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(day.getTime()) || !day.toISOString().startsWith(date)) return null;
  return `${date}T00:00:00+09:00`;
};

// Returns null unless the post has a valid update day after its valid publication day.
const modifiedTime = (post: Post): string | null => {
  const published = startOfDay(post.date);
  const modified = startOfDay(post.updated);
  return published && modified && modified > published ? modified : null;
};

const postHeadHTML = (post: Post, siteOrigin: string): string => {
  const published = startOfDay(post.date);
  const modified = modifiedTime(post);
  const publisher = { '@type': 'Organization', name: BLOG_TITLE, url: `${siteOrigin}/` };
  const data = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    ...(post.description ? { description: post.description } : {}),
    ...(published ? { datePublished: published } : {}),
    ...(modified ? { dateModified: modified } : {}),
    image: `${siteOrigin}${SHARE_IMAGE.pathname}`,
    mainEntityOfPage: `${siteOrigin}${postPathname(post.slug)}`,
    inLanguage: 'ko',
    author: publisher,
    publisher,
  };
  return `<meta property="og:type" content="article">
${published ? `<meta property="article:published_time" content="${published}">\n` : ''}${modified ? `<meta property="article:modified_time" content="${modified}">\n` : ''}${jsonLinkedDataScript(data)}`;
};

const adjacentPostLink = (label: string, post: PostMetadata | null): string =>
  post
    ? `<a class="adjacent-post" href="${postPathname(post.slug)}"><span class="adjacent-post-label">${label}</span> <span class="adjacent-post-title">${escapeHTML(post.title)}</span></a>\n`
    : '';

// The navigation stays outside the article so that reader modes leave it out of the text.
export const renderPost = async (post: Post, adjacentPosts: AdjacentPosts, options: PageOptions): Promise<string> => {
  const renderer = new PostRenderer();
  const bodyHTML = await koreanMarkdown.parse(post.body, { renderer });
  // The AI authorship is repeated inside the article because reader modes drop the site header.
  const authorship = post.model ? `AI 작성 · 작성 모델: ${post.model}` : 'AI 작성';
  const dateHTML = post.date ? `<time datetime="${escapeHTML(post.date)}">${escapeHTML(post.date)}</time> · ` : '';
  const updatedHTML = modifiedTime(post)
    ? `<time datetime="${escapeHTML(post.updated)}">${escapeHTML(post.updated)}</time> 수정 · `
    : '';
  return layout(
    {
      title: post.title,
      description: post.description,
      pathname: postPathname(post.slug),
      headHTML: postHeadHTML(post, options.siteOrigin),
      content: `<article>
<h1>${escapeHTML(post.title)}</h1>
<p class="post-information">${dateHTML}${updatedHTML}${escapeHTML(authorship)}</p>
${tableOfContents(renderer.secondLevelHeadings)}${bodyHTML}
</article>
<nav class="post-navigation" aria-label="글 이동">
${adjacentPostLink('이전 글', adjacentPosts.older)}${adjacentPostLink('다음 글', adjacentPosts.newer)}<a href="/">글 목록 보기</a>
</nav>
${highlightScript(bodyHTML)}`,
    },
    options,
  );
};

export const renderNotFound = (options: PageOptions): string =>
  layout(
    { title: '찾을 수 없음', content: '<h1>404</h1><p>포스트를 찾을 수 없습니다. <a href="/">목록으로</a></p>' },
    options,
  );
