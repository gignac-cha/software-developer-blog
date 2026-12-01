import { getPost, listPosts } from './post.ts';
import { renderIndex, renderNotFound, renderPost } from './page.ts';

interface Environment {
  POSTS: R2Bucket;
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

    if (pathname === '/') {
      return htmlResponse(renderIndex(await listPosts(environment.POSTS)));
    }

    const postMatch = pathname.match(/^\/posts\/([a-z0-9-]+)\/?$/);
    if (postMatch) {
      const post = await getPost(environment.POSTS, postMatch[1]);
      if (post) return htmlResponse(await renderPost(post));
    }

    return htmlResponse(renderNotFound(), 404);
  },
} satisfies ExportedHandler<Environment>;
