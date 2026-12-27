import { AI_NOTICE, BLOG_TITLE, escapeHTML, FEED_PATHNAME, postPathname, publishedTime } from './page.ts';
import type { ListedPost } from './post.ts';

const MAXIMUM_ENTRIES = 20;

// XML 1.0 forbids these characters even when they are escaped, and one of them makes the whole feed unreadable.
const FORBIDDEN_CHARACTERS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g;

const escapeXML = (value: string): string => escapeHTML(value.replace(FORBIDDEN_CHARACTERS, ''));

const renderEntry = (post: ListedPost, siteOrigin: string): string => {
  const url = escapeXML(`${siteOrigin}${postPathname(post.slug)}`);
  const published = publishedTime(post.date);
  return [
    '<entry>',
    `<id>${url}</id>`,
    `<title>${escapeXML(post.title)}</title>`,
    `<link rel="alternate" type="text/html" href="${url}"/>`,
    `<updated>${post.uploaded.toISOString()}</updated>`,
    ...(published ? [`<published>${published}</published>`] : []),
    ...(post.description ? [`<summary>${escapeXML(post.description)}</summary>`] : []),
    '</entry>',
  ].join('\n');
};

// Renders an Atom 1.0 feed (RFC 4287) of the first posts in the given order.
// Post bodies are left out: converting them all could exceed the 10 ms CPU limit of the free plan.
export const renderFeed = (posts: ListedPost[], siteOrigin: string): string => {
  const entries = posts.slice(0, MAXIMUM_ENTRIES);
  // The updated element is required, so a feed without posts gets the fixed date 1970-01-01.
  const updated = new Date(Math.max(0, ...entries.map((post) => post.uploaded.getTime())));
  const homeURL = escapeXML(`${siteOrigin}/`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="ko">
<id>${homeURL}</id>
<title>${escapeXML(BLOG_TITLE)}</title>
<subtitle>${escapeXML(AI_NOTICE)}</subtitle>
<updated>${updated.toISOString()}</updated>
<author><name>${escapeXML(BLOG_TITLE)}</name></author>
<link rel="self" type="application/atom+xml" href="${escapeXML(siteOrigin + FEED_PATHNAME)}"/>
<link rel="alternate" type="text/html" href="${homeURL}"/>
${entries.map((post) => renderEntry(post, siteOrigin)).join('\n')}
</feed>
`;
};
