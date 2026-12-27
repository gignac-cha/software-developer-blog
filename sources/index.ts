import footprintBundle from '../node_modules/@tes.cha/footprint/footprint.bundle.js';
import { renderRobots, renderSitemap } from './crawler.ts';
import { renderFeed } from './feed.ts';
import { getPost, listPosts, listPostSlugs } from './post.ts';
import { FEED_PATHNAME, renderIndex, renderNotFound, renderPost, type PageOptions } from './page.ts';

interface Environment {
  POSTS: R2Bucket;
  SITE_ORIGIN: string;
  FOOTPRINT_ENDPOINT?: string;
}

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

    if (pathname === '/') {
      return htmlResponse(renderIndex(await listPosts(environment.POSTS), options));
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
      const posts = await listPosts(environment.POSTS);
      return crawlerResponse(renderFeed(posts, options.siteOrigin), 'application/atom+xml; charset=utf-8');
    }

    const postMatch = pathname.match(/^\/posts\/([a-z0-9-]+)\/?$/);
    if (postMatch) {
      const post = await getPost(environment.POSTS, postMatch[1]);
      if (post) return htmlResponse(await renderPost(post, options));
    }

    return htmlResponse(renderNotFound(options), 404);
  },
} satisfies ExportedHandler<Environment>;
