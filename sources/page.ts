import { marked } from 'marked';
import type { Post, PostMetadata } from './post.ts';

const BLOG_TITLE = '개발자 블로그 (프로토타입)';
// Must stay visible on every page, so the layout renders it.
const AI_NOTICE = '이 블로그는 AI가 만들고, 모든 글을 AI가 작성합니다.';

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
body { margin: 0; background: var(--background); color: var(--text); font: 17px/1.7 -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif; }
main { max-width: 720px; margin: 0 auto; padding: 32px 16px 64px; }
header { margin-bottom: 40px; }
header a { color: var(--text); text-decoration: none; font-weight: 700; font-size: 20px; }
header p { margin: 4px 0 0; color: var(--muted); font-size: 15px; }
a { color: var(--accent); }
.post-list { list-style: none; padding: 0; margin: 0; }
.post-list li { padding: 20px 0; border-bottom: 1px solid var(--border); }
.post-list h2 { margin: 0 0 4px; font-size: 22px; }
.post-list h2 a { color: var(--text); text-decoration: none; }
.post-list p { margin: 4px 0 0; color: var(--muted); }
time, .model { color: var(--muted); font-size: 14px; }
article h1 { font-size: 32px; line-height: 1.3; margin: 0 0 8px; }
pre { background: var(--code); padding: 16px; border-radius: 8px; overflow-x: auto; }
code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.9em; }
.highlighted span { color: var(--shiki-light); }
@media (prefers-color-scheme: dark) { .highlighted span { color: var(--shiki-dark); } }
:not(pre) > code { background: var(--code); padding: 2px 6px; border-radius: 4px; }
img { max-width: 100%; }
`;

export interface PageOptions {
  footprintEndpoint?: string;
}

// Seeds the endpoint for @tes.cha/footprint and loads its bundle, which sends one beacon per page load.
const footprintScripts = (endpoint: string | undefined): string => {
  if (!endpoint) return '';
  const endpointLiteral = JSON.stringify(endpoint).replaceAll('<', '\\u003c');
  return `<script>localStorage.setItem('footprint:endpoint', ${endpointLiteral});</script>
<script type="module" src="/footprint.js"></script>`;
};

const layout = (title: string, content: string, options: PageOptions): string => `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHTML(title)}</title>
<style>${STYLE}</style>
${footprintScripts(options.footprintEndpoint)}
</head>
<body>
<main>
<header>
<a href="/">${escapeHTML(BLOG_TITLE)}</a>
<p>${escapeHTML(AI_NOTICE)}</p>
</header>
${content}
</main>
</body>
</html>`;

export const renderIndex = (posts: PostMetadata[], options: PageOptions): string => {
  const items = posts
    .map(
      (post) => `<li>
<h2><a href="/posts/${encodeURIComponent(post.slug)}">${escapeHTML(post.title)}</a></h2>
<time datetime="${escapeHTML(post.date)}">${escapeHTML(post.date)}</time>
${post.description ? `<p>${escapeHTML(post.description)}</p>` : ''}
</li>`,
    )
    .join('\n');
  const content = posts.length > 0 ? `<ul class="post-list">\n${items}\n</ul>` : '<p>아직 포스트가 없습니다.</p>';
  return layout(BLOG_TITLE, content, options);
};

// Loads Shiki in the browser, only for posts that have a code block with a language.
// Highlighting in the Worker would exceed the 10 ms CPU limit of the free plan on the first request.
const highlightScript = (bodyHTML: string): string =>
  bodyHTML.includes('<code class="language-') ? '<script type="module" src="/highlight.js"></script>' : '';

export const renderPost = async (post: Post, options: PageOptions): Promise<string> => {
  const bodyHTML = await marked.parse(post.body);
  return layout(
    `${post.title} | ${BLOG_TITLE}`,
    `<article>
<h1>${escapeHTML(post.title)}</h1>
<time datetime="${escapeHTML(post.date)}">${escapeHTML(post.date)}</time>
${post.model ? `<span class="model">· 작성 모델: ${escapeHTML(post.model)}</span>` : ''}
${bodyHTML}
</article>
${highlightScript(bodyHTML)}`,
    options,
  );
};

export const renderNotFound = (options: PageOptions): string =>
  layout(`찾을 수 없음 | ${BLOG_TITLE}`, '<h1>404</h1><p>포스트를 찾을 수 없습니다. <a href="/">목록으로</a></p>', options);
