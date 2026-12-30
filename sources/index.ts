import footprintBundle from '../node_modules/@tes.cha/footprint/footprint.bundle.js';
import { renderRobots, renderSitemap } from './crawler.ts';
import { MAXIMUM_FEED_ENTRIES, renderFeed } from './feed.ts';
import { getAdjacentPosts, getPost, listNewestPostSlugs, listPostSlugs, readListedPosts } from './post.ts';
import { FEED_PATHNAME, renderNotFound, renderPost, renderPostList, type PageOptions } from './page.ts';

interface Environment {
  POSTS: R2Bucket;
  SITE_ORIGIN: string;
  FOOTPRINT_ENDPOINT?: string;
}

const POSTS_PER_PAGE = 10;

const htmlResponse = (html: string, status = 200): Response =>
  new Response(html, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=60',
    },
  });

const crawlerResponse = (body: string, contentType: string): Response =>
  new Response(body, { headers: { 'content-type': contentType, 'cache-control': 'public, max-age=3600' } });

// Responds with one page of the post list, or with 404 when there is no such page.
const postListResponse = async (bucket: R2Bucket, pageNumber: number, options: PageOptions): Promise<Response> => {
  const slugs = await listNewestPostSlugs(bucket);
  // A blog without posts still has its first page.
  const pageCount = Math.max(1, Math.ceil(slugs.length / POSTS_PER_PAGE));
  if (pageNumber > pageCount) return htmlResponse(renderNotFound(options), 404);
  const pageSlugs = slugs.slice((pageNumber - 1) * POSTS_PER_PAGE, pageNumber * POSTS_PER_PAGE);
  return htmlResponse(renderPostList(await readListedPosts(bucket, pageSlugs), { pageNumber, pageCount }, options));
};

export default {
  async fetch(request, environment): Promise<Response> {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
    }

    const { pathname } = new URL(request.url);
    const options: PageOptions = {
      siteOrigin: environment.SITE_ORIGIN,
      footprintEndpoint: environment.FOOTPRINT_ENDPOINT,
    };

    if (pathname === '/') return postListResponse(environment.POSTS, 1, options);

    const pageMatch = pathname.match(/^\/pages\/([1-9][0-9]*)\/?$/);
    if (pageMatch) {
      const pageNumber = Number(pageMatch[1]);
      // The first page has only one address.
      if (pageNumber === 1) return new Response(null, { status: 301, headers: { location: '/' } });
      return postListResponse(environment.POSTS, pageNumber, options);
    }

    if (pathname === '/footprint.js') {
      return new Response(footprintBundle, {
        headers: {
          'content-type': 'text/javascript; charset=utf-8',
          'cache-control': 'public, max-age=3600',
        },
      });
    }

    if (pathname === '/robots.txt') {
      return crawlerResponse(renderRobots(options.siteOrigin), 'text/plain; charset=utf-8');
    }

    if (pathname === '/sitemap.xml') {
      const slugs = await listPostSlugs(environment.POSTS);
      return crawlerResponse(renderSitemap(slugs, options.siteOrigin), 'application/xml; charset=utf-8');
    }

    if (pathname === FEED_PATHNAME) {
      const slugs = await listNewestPostSlugs(environment.POSTS);
      const posts = await readListedPosts(environment.POSTS, slugs.slice(0, MAXIMUM_FEED_ENTRIES));
      return crawlerResponse(renderFeed(posts, options.siteOrigin), 'application/atom+xml; charset=utf-8');
    }

    const postMatch = pathname.match(/^\/posts\/([a-z0-9-]+)\/?$/);
    if (postMatch) {
      // Starts together with the post read. A missing post returns 404 without waiting for it.
      const adjacentPosts = getAdjacentPosts(environment.POSTS, postMatch[1]);
      const post = await getPost(environment.POSTS, postMatch[1]);
      if (post) return htmlResponse(await renderPost(post, await adjacentPosts, options));
    }

    return htmlResponse(renderNotFound(options), 404);
  },
} satisfies ExportedHandler<Environment>;
