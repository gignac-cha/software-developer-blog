import { insertFootprint, parseFootprint } from './footprint.ts';

interface Environment {
  FOOTPRINTS: D1Database;
}

// sendBeacon payloads are capped at about 64 KiB by browsers; reject anything larger.
const MAXIMUM_BODY_BYTES = 64 * 1024;

// No CORS headers on purpose: footprint sends `text/plain`, a CORS-simple request, and never
// reads the response.
export default {
  async fetch(request, environment): Promise<Response> {
    if (request.method === 'GET' || request.method === 'HEAD') {
      return new Response('footprint collector\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }
    if (request.method !== 'POST') {
      return new Response('Method Not Allowed', { status: 405, headers: { allow: 'GET, HEAD, POST' } });
    }

    const contentLength = Number(request.headers.get('content-length') ?? '0');
    if (contentLength > MAXIMUM_BODY_BYTES) {
      return new Response('Payload Too Large', { status: 413 });
    }
    const body = await request.text();
    if (new TextEncoder().encode(body).byteLength > MAXIMUM_BODY_BYTES) {
      return new Response('Payload Too Large', { status: 413 });
    }

    const payload = parseFootprint(body);
    if (!payload) {
      return new Response('Bad Request', { status: 400 });
    }

    const country = typeof request.cf?.country === 'string' ? request.cf.country : null;
    await insertFootprint(environment.FOOTPRINTS, payload, body, country);
    return new Response(null, { status: 204 });
  },
} satisfies ExportedHandler<Environment>;
