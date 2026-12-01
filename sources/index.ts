import footprintBundle from '../node_modules/@tes.cha/footprint/footprint.bundle.js';
import { getPost, listPosts } from './post.ts';
import { renderIndex, renderNotFound, renderPost, type PageOptions } from './page.ts';

interface Environment {
  POSTS: R2Bucket;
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

export default {
  async fetch(request, environment): Promise<Response> {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
    }

    const { pathname } = new URL(request.url);
    const options: PageOptions = { footprintEndpoint: environment.FOOTPRINT_ENDPOINT };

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

    const postMatch = pathname.match(/^\/posts\/([a-z0-9-]+)\/?$/);
    if (postMatch) {
      const post = await getPost(environment.POSTS, postMatch[1]);
      if (post) return htmlResponse(await renderPost(post, options));
    }

    return htmlResponse(renderNotFound(options), 404);
  },
} satisfies ExportedHandler<Environment>;
