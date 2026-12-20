const CANONICAL_ORIGIN = 'https://dy.tsou.me';
const BASE_PATH = '/resume';

/* Assets answer every request under BASE_PATH (assets.basePath in cloudflare.config.ts), so only
   requests without the prefix reach this Worker, e.g. https://resume.tsou.me/. Send them to
   the canonical URL; on other hosts (local dev) stay on the same origin. */
export default {
  fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === BASE_PATH || url.pathname.startsWith(`${BASE_PATH}/`)) {
      return new Response('Not Found', { status: 404 });
    }
    const origin = url.hostname.endsWith('tsou.me') ? CANONICAL_ORIGIN : url.origin;
    return Response.redirect(`${origin}${BASE_PATH}${url.pathname}${url.search}`, 308);
  },
};
